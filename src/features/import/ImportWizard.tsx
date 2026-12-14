import { Check, CircleAlert, Download, FileSpreadsheet, LoaderCircle } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { z } from 'zod'
import { Dialog } from '@/components/Dialog'
import { useErrorMessage } from '@/lib/errors'
import { chunk } from '@/lib/list'
import { useInvalidate } from '@/lib/mutations'
import { applyMapping, autoMap, duplicates, PartialImportError, validateRows, type ImportColumn, type Row, type RowResult } from './core'
import { downloadTemplate, readSheet } from './sheet'

export interface ImportSpec<T> {
  /** Resource key for invalidation and the template filename. */
  resource: 'locations' | 'categories' | 'users' | 'assets' | 'records' | 'issues'
  title: string
  columns: ImportColumn[]
  notes: string[]
  /** Turn a mapped row into a payload candidate (may resolve codes to ids via `context`). */
  build: (row: Row, context: Record<string, string>) => unknown
  schema: z.ZodType<T>
  /** Columns whose values must be unique inside the file (codes, tags, emails, serials). */
  unique?: string | string[]
  /** Lookup table loaded before validation (e.g. category code -> id). */
  loadContext?: (rows: Row[]) => Promise<Record<string, string>>
  send: (items: T[]) => Promise<unknown>
}

type Stage = 'pick' | 'map' | 'review' | 'sending' | 'done'


/**
 * Spreadsheet import (FND-13): template → pick file → map columns → validate every row → send valid
 * rows in chunks of 100 to the `/bulk` endpoint. Each chunk is all-or-nothing on the backend, so a
 * failed chunk is reported with its row range and the others still land.
 */
export function ImportWizard<T>({ spec, onClose }: { spec: ImportSpec<T>; onClose: () => void }) {
  const { t } = useTranslation()
  const message = useErrorMessage()
  const invalidate = useInvalidate()
  const [stage, setStage] = useState<Stage>('pick')
  const [file, setFile] = useState<{ name: string; headers: string[]; rows: Row[] } | null>(null)
  const [mapping, setMapping] = useState<Record<string, string | undefined>>({})
  const [context, setContext] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [progress, setProgress] = useState({ done: 0, total: 0 })
  const [outcome, setOutcome] = useState<{ sent: number; failed: { lines: string; reason: string }[] } | null>(null)

  const results: RowResult<T>[] = useMemo(() => {
    if (!file || stage === 'pick' || stage === 'map') return []
    const rows = applyMapping(file.rows, mapping)
    const res = validateRows(rows, spec.columns, (r) => spec.build(r, context), spec.schema)
    for (const key of [spec.unique ?? []].flat()) {
      const header = spec.columns.find((c) => c.key === key)?.header ?? key
      for (const [i, msg] of duplicates(rows, key)) res[i] = { ...res[i], value: undefined, errors: [...res[i].errors, `${header}: ${msg}`] }
    }
    return res
  }, [file, mapping, context, stage, spec])
  const valid = results.filter((r) => r.value !== undefined)
  const invalid = results.filter((r) => r.errors.length)
  const missingRequired = spec.columns.filter((c) => c.required && !mapping[c.key])

  async function pick(f: File) {
    setError(null)
    setBusy(true)
    try {
      const sheet = await readSheet(f)
      if (!sheet.rows.length) throw new Error(t('importer.emptyFile'))
      setFile({ name: f.name, ...sheet })
      setMapping(autoMap(sheet.headers, spec.columns))
      setStage('map')
    } catch (e) {
      setError(message(e))
    } finally {
      setBusy(false)
    }
  }

  async function review() {
    setError(null)
    setBusy(true)
    try {
      setContext((await spec.loadContext?.(applyMapping(file?.rows ?? [], mapping))) ?? {})
      setStage('review')
    } catch (e) {
      setError(message(e))
    } finally {
      setBusy(false)
    }
  }

  async function send() {
    setStage('sending')
    const parts = chunk(valid, 100)
    setProgress({ done: 0, total: valid.length })
    let sent = 0
    const failed: { lines: string; reason: string }[] = []
    for (const part of parts) {
      try {
        await spec.send(part.map((r) => r.value as T))
        sent += part.length
      } catch (e) {
        // Row-by-row senders report how far they got, so rows already created are not re-reported.
        const done = e instanceof PartialImportError ? e.done : 0
        sent += done
        const rest = part.slice(done)
        failed.push({ lines: `${rest[0].line}–${rest[rest.length - 1].line}`, reason: message(e instanceof PartialImportError ? e.cause : e) })
      }
      setProgress({ done: sent, total: valid.length })
    }
    await invalidate(spec.resource)
    setOutcome({ sent, failed })
    setStage('done')
  }

  const footer =
    stage === 'map' ? (
      <>
        <button type="button" className="btn" onClick={() => setStage('pick')}>
          {t('common.back')}
        </button>
        <button type="button" className="btn btn-primary" disabled={missingRequired.length > 0 || busy} onClick={review}>
          {busy && <LoaderCircle size={15} className="animate-spin" aria-hidden />}
          {t('importer.validate')}
        </button>
      </>
    ) : stage === 'review' ? (
      <>
        <button type="button" className="btn" onClick={() => setStage('map')}>
          {t('common.back')}
        </button>
        <button type="button" className="btn btn-primary" disabled={!valid.length} onClick={send}>
          {t('importer.send', { count: valid.length })}
        </button>
      </>
    ) : stage === 'done' ? (
      <button type="button" className="btn btn-primary" onClick={onClose}>
        {t('common.close')}
      </button>
    ) : undefined

  return (
    <Dialog title={spec.title} onClose={stage === 'sending' ? () => {} : onClose} size="lg" footer={footer}>
      {error && (
        <p role="alert" className="mb-3 rounded-md bg-danger-tint px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}

      {stage === 'pick' && (
        <div className="space-y-4">
          <ol className="list-decimal space-y-1 pl-5 text-sm text-ink-2">
            <li>{t('importer.step1')}</li>
            <li>{t('importer.step2')}</li>
            <li>{t('importer.step3')}</li>
          </ol>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn" onClick={() => void downloadTemplate(spec.resource, spec.columns, spec.notes)}>
              <Download size={15} aria-hidden />
              {t('importer.template')}
            </button>
            <label className="btn btn-primary cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink">
              {busy ? <LoaderCircle size={15} className="animate-spin" aria-hidden /> : <FileSpreadsheet size={15} aria-hidden />}
              {t('importer.choose')}
              <input
                type="file"
                accept=".xlsx,.xls,.csv,.ods,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  e.target.value = ''
                  if (f) void pick(f)
                }}
              />
            </label>
          </div>
          <ul className="list-disc space-y-1 pl-5 text-xs text-ink-2">
            {spec.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </div>
      )}

      {stage === 'map' && file && (
        <div className="space-y-3">
          <p className="text-sm text-ink-2">{t('importer.mapIntro', { file: file.name, count: file.rows.length })}</p>
          <table className="w-full text-sm">
            <caption className="sr-only">{t('importer.mapping')}</caption>
            <thead className="text-left text-ink-2">
              <tr>
                <th scope="col" className="py-1.5 font-medium">{t('importer.field')}</th>
                <th scope="col" className="py-1.5 font-medium">{t('importer.column')}</th>
              </tr>
            </thead>
            <tbody>
              {spec.columns.map((c) => (
                <tr key={c.key} className="border-t border-rule">
                  <th scope="row" className="py-1.5 pr-3 text-left font-normal">
                    {c.header}
                    {c.required && <span aria-hidden> *</span>}
                  </th>
                  <td className="py-1.5">
                    <select
                      className="field"
                      aria-label={c.header}
                      aria-invalid={c.required && !mapping[c.key] ? true : undefined}
                      value={mapping[c.key] ?? ''}
                      onChange={(e) => setMapping((m) => ({ ...m, [c.key]: e.target.value || undefined }))}
                    >
                      <option value="">{t('importer.skip')}</option>
                      {file.headers.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {missingRequired.length > 0 && <p className="text-sm text-danger">{t('importer.needColumns', { names: missingRequired.map((c) => c.header).join(', ') })}</p>}
        </div>
      )}

      {stage === 'review' && (
        <div className="space-y-3">
          <p className="flex flex-wrap gap-4 text-sm" aria-live="polite">
            <span className="inline-flex items-center gap-1.5 text-ledger">
              <Check size={15} aria-hidden />
              {t('importer.validRows', { count: valid.length })}
            </span>
            <span className={`inline-flex items-center gap-1.5 ${invalid.length ? 'text-danger' : 'text-ink-2'}`}>
              <CircleAlert size={15} aria-hidden />
              {t('importer.invalidRows', { count: invalid.length })}
            </span>
          </p>
          {invalid.length > 0 && (
            <>
              <p className="text-sm text-ink-2">{t('importer.invalidHint')}</p>
              <div className="max-h-72 overflow-y-auto rounded-md border border-rule">
                <table className="w-full text-sm">
                  <caption className="sr-only">{t('importer.problems')}</caption>
                  <thead className="sticky top-0 bg-label text-left text-ink-2">
                    <tr>
                      <th scope="col" className="w-16 px-3 py-1.5 font-medium">{t('importer.row')}</th>
                      <th scope="col" className="px-3 py-1.5 font-medium">{t('importer.problem')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invalid.slice(0, 200).map((r) => (
                      <tr key={r.index} className="border-t border-rule align-top">
                        <th scope="row" className="px-3 py-1.5 text-left font-normal tabular-nums">
                          {r.line}
                        </th>
                        <td className="px-3 py-1.5">{r.errors.join('; ')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
          <p className="text-xs text-ink-2">{t('importer.chunks', { count: Math.ceil(valid.length / 100) })}</p>
        </div>
      )}

      {stage === 'sending' && (
        <p role="status" className="flex items-center gap-2 text-sm">
          <LoaderCircle size={16} className="animate-spin" aria-hidden />
          {t('importer.sending', progress)}
        </p>
      )}

      {stage === 'done' && outcome && (
        <div className="space-y-3" role="status">
          <p className="flex items-center gap-2 font-medium text-ledger">
            <Check size={16} aria-hidden />
            {t('importer.imported', { count: outcome.sent })}
          </p>
          {invalid.length > 0 && <p className="text-sm text-ink-2">{t('importer.skipped', { count: invalid.length })}</p>}
          {outcome.failed.map((f) => (
            <p key={f.lines} className="rounded-md bg-danger-tint px-3 py-2 text-sm text-danger">
              {t('importer.chunkFailed', { lines: f.lines, reason: f.reason })}
            </p>
          ))}
        </div>
      )}
    </Dialog>
  )
}
