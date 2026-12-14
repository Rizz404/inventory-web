import { useNavigate } from '@tanstack/react-router'
import { Check, CircleAlert, LoaderCircle } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ApiError } from '@/api/client'
import { api } from '@/api/resources'
import type { Asset } from '@/api/types'
import { Dialog } from '@/components/Dialog'
import { Field } from '@/components/Field'
import { encodeDataMatrix } from '@/lib/datamatrix'
import { useErrorMessage } from '@/lib/errors'
import { chunk } from '@/lib/list'
import { useInvalidate } from '@/lib/mutations'
import { batchBySize } from '@/lib/upload'
import { copyPayload, freeTags, pairUploads } from './duplicate'

type Step = 'tags' | 'labels' | 'upload' | 'create'
type Phase = { step: Step; done: number; total: number }

/**
 * Duplicate an asset ×N (AST-4): generate-bulk-tags → encode Data Matrix PNGs in the browser →
 * upload/bulk-datamatrix → POST /assets/bulk. Copies keep shared fields; serial and holder are not
 * copied. Failed label uploads are reported per tag; those copies are created without a label.
 */
export function DuplicateWizard({ source, onClose }: { source: Asset; onClose: () => void }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const message = useErrorMessage()
  const invalidate = useInvalidate()
  const [quantity, setQuantity] = useState(5)
  const [phase, setPhase] = useState<Phase | null>(null)
  const [result, setResult] = useState<{ created: string[]; labelFailed: string[] } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const valid = Number.isInteger(quantity) && quantity >= 1 && quantity <= 100

  async function run() {
    setError(null)
    setResult(null)
    try {
      setPhase({ step: 'tags', done: 0, total: 1 })
      const gen = (await api.assets.generateBulkTags(source.categoryId, quantity)).data
      // Global uniqueness check (gap B17): skip any generated tag that already exists.
      const checks = await Promise.all(gen.tags.map(async (tag) => [tag, (await api.assets.tagExists(tag)).data.exists] as const))
      const taken = new Set(checks.filter(([, exists]) => exists).map(([tag]) => tag))
      let tags = gen.tags
      if (taken.size) {
        tags = freeTags(gen.categoryCode, gen.startIncrement, quantity, taken)
        const recheck = await Promise.all(tags.map(async (tag) => (await api.assets.tagExists(tag)).data.exists))
        tags = tags.filter((_, i) => !recheck[i])
      }

      if (!tags.length) throw new Error(t('duplicate.noFreeTags'))
      setPhase({ step: 'labels', done: 0, total: tags.length })
      const files: { tag: string; file: Blob }[] = []
      for (const tag of tags) {
        files.push({ tag, file: await encodeDataMatrix(tag) })
        setPhase({ step: 'labels', done: files.length, total: tags.length })
      }

      setPhase({ step: 'upload', done: 0, total: tags.length })
      const urls: string[] = []
      let uploadUnavailable = false
      for (const batch of batchBySize(files, (f) => f.file.size)) {
        try {
          const res = await api.assets.uploadDataMatrix(batch)
          urls.push(...batch.map((b, i) => res.data.urls[res.data.assetTags.indexOf(b.tag)] ?? res.data.urls[i] ?? ''))
        } catch (e) {
          // Without Cloudinary the server answers 400/500 for every upload; copies are still created without labels.
          if (e instanceof ApiError && (e.status === 400 || e.status >= 500)) {
            uploadUnavailable = true
            urls.push(...batch.map(() => ''))
          } else throw e
        }
        setPhase({ step: 'upload', done: urls.length, total: tags.length })
      }
      const { failed } = pairUploads(tags, urls)

      setPhase({ step: 'create', done: 0, total: tags.length })
      const created: string[] = []
      try {
        for (const part of chunk(tags, 100)) {
          const res = await api.assets.bulkCreate(part.map((tag) => copyPayload(source, tag, urls[tags.indexOf(tag)])))
          created.push(...(res.data.assets ?? []).map((a) => a.assetTag))
          setPhase({ step: 'create', done: created.length, total: tags.length })
        }
      } catch (e) {
        // Remove labels uploaded for copies that were not created, so no orphan images stay behind.
        const orphaned = tags.filter((tag, i) => urls[i] && !created.includes(tag))
        if (orphaned.length) await api.assets.deleteDataMatrix(orphaned).catch(() => {})
        throw e
      }
      await invalidate('assets')
      setResult({ created, labelFailed: uploadUnavailable ? tags : failed })
    } catch (e) {
      setError(message(e))
    } finally {
      setPhase(null)
    }
  }

  const busy = !!phase
  return (
    <Dialog
      title={t('duplicate.title', { tag: source.assetTag })}
      onClose={busy ? () => {} : onClose}
      footer={
        result ? (
          <>
            <button type="button" className="btn" onClick={onClose}>
              {t('common.close')}
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={async () => {
                onClose()
                await navigate({ to: '/assets', search: { categoryId: source.categoryId, sortBy: 'createdAt', sortOrder: 'desc' } })
              }}
            >
              {t('duplicate.viewCopies')}
            </button>
          </>
        ) : (
          <>
            <button type="button" className="btn" onClick={onClose} disabled={busy}>
              {t('common.cancel')}
            </button>
            <button type="button" className="btn btn-primary" onClick={run} disabled={busy || !valid}>
              {busy && <LoaderCircle size={15} className="animate-spin" aria-hidden />}
              {t('duplicate.run', { count: valid ? quantity : 0 })}
            </button>
          </>
        )
      }
    >
      {!result && (
        <div className="space-y-4">
          <p className="text-sm text-ink-2">{t('duplicate.intro')}</p>
          <Field label={t('duplicate.quantity')} hint={t('duplicate.quantityHint')} error={!valid ? t('duplicate.quantityRange') : undefined}>
            <input
              type="number"
              min={1}
              max={100}
              step={1}
              className="field w-32"
              value={Number.isNaN(quantity) ? '' : quantity}
              disabled={busy}
              onChange={(e) => setQuantity(e.target.valueAsNumber)}
            />
          </Field>
          <ol className="space-y-1.5 text-sm" aria-live="polite">
            {(['tags', 'labels', 'upload', 'create'] as const).map((s, i) => {
              const order = ['tags', 'labels', 'upload', 'create'].indexOf(phase?.step ?? '')
              const state = !phase ? 'todo' : i < order ? 'done' : i === order ? 'now' : 'todo'
              return (
                <li key={s} className={`flex items-center gap-2 ${state === 'todo' ? 'text-ink-3' : ''}`}>
                  {state === 'done' ? <Check size={14} className="text-ledger" aria-hidden /> : state === 'now' ? <LoaderCircle size={14} className="animate-spin" aria-hidden /> : <span className="size-3.5" />}
                  {t(`duplicate.step.${s}`)}
                  {state === 'now' && phase && phase.total > 1 && <span className="text-ink-2 tabular-nums">{`${phase.done}/${phase.total}`}</span>}
                </li>
              )
            })}
          </ol>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-3 rounded-md bg-danger-tint px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}
      {result && (
        <div className="space-y-3" role="status">
          <p className="flex items-center gap-2 font-medium text-ledger">
            <Check size={16} aria-hidden />
            {t('duplicate.created', { count: result.created.length })}
          </p>
          <p className="code text-sm break-words">{result.created.join(', ')}</p>
          {result.labelFailed.length > 0 && (
            <div className="rounded-md bg-sticker-tint p-3 text-sm text-sticker-ink">
              <p className="flex items-center gap-2 font-medium">
                <CircleAlert size={15} aria-hidden />
                {t('duplicate.labelFailed', { count: result.labelFailed.length })}
              </p>
              <p className="code mt-1 break-words">{result.labelFailed.join(', ')}</p>
            </div>
          )}
        </div>
      )}
    </Dialog>
  )
}
