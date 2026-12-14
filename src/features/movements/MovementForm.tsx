import { zodResolver } from '@hookform/resolvers/zod'
import { useQueries } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { api } from '@/api/resources'
import type { Asset } from '@/api/types'
import { EntityPicker } from '@/components/EntityPicker'
import { FormDialog } from '@/components/FormDialog'
import { TranslationFields } from '@/components/TranslationFields'
import { useErrorMessage } from '@/lib/errors'
import { applyServerErrors } from '@/lib/formErrors'
import { chunk } from '@/lib/list'
import { useInvalidate } from '@/lib/mutations'
import { emptyTranslations, toTranslations } from '@/lib/translations'
import { notesSchema } from './notesSchema'
import { movementProblems } from './rules'

const schema = z.object({
  assetIds: z.array(z.string()).min(1),
  toLocationId: z.string().optional(),
  toUserId: z.string().optional(),
  translations: notesSchema,
})
type Values = z.infer<typeof schema>

/**
 * Move one asset, or several to the same destination (MOV-2). The backend derives FROM from each
 * asset's current location and holder and updates the asset in the same transaction.
 */
export function MovementForm({ assetId, onClose, onSaved }: { assetId?: string; onClose: () => void; onSaved?: () => void }) {
  const { t } = useTranslation()
  const message = useErrorMessage()
  const invalidate = useInvalidate()
  const [error, setError] = useState<string | null>(null)
  const [adding, setAdding] = useState<string | undefined>()
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { assetIds: assetId ? [assetId] : [], toLocationId: undefined, toUserId: undefined, translations: emptyTranslations(['notes']) },
  })
  const { errors } = form.formState
  const [ids, toLocationId, toUserId] = useWatch({ control: form.control, name: ['assetIds', 'toLocationId', 'toUserId'] })

  // Current state of every selected asset, to show FROM and reject no-op moves before sending.
  const assets = useQueries({
    queries: ids.map((id) => ({ queryKey: ['assets', 'detail', id], queryFn: () => api.assets.get(id), select: (r: { data: Asset }) => r.data })),
  })
  const loaded = assets.map((q) => q.data).filter((a): a is Asset => !!a)
  const problems = movementProblems(loaded, { toLocationId, toUserId })

  async function onSubmit(v: Values) {
    setError(null)
    if (!v.toLocationId && !v.toUserId) return setError(t('moveForm.needDestination'))
    if (problems.length) return setError(t('moveForm.sameDestination', { tags: problems.map((a) => a.assetTag).join(', ') }))
    const translations = toTranslations(v.translations, 'notes') as { langCode: string; notes: string }[]
    const items = v.assetIds.map((assetId) => ({
      assetId,
      toLocationId: v.toLocationId,
      toUserId: v.toUserId,
      translations: translations.length ? translations : undefined,
    }))
    try {
      if (items.length === 1) await api.movements.create(items[0])
      else for (const part of chunk(items, 100)) await api.movements.bulkCreate(part)
      await invalidate('movements')
      onSaved?.()
      onClose()
    } catch (e) {
      const rest = applyServerErrors(e, form.setError, ['toLocationId', 'toUserId'])
      setError(rest[0] ?? message(e))
    }
  }

  return (
    <FormDialog title={t('moveForm.title', { count: ids.length || 1 })} form={form} onSubmit={onSubmit} onClose={onClose} error={error} submitLabel={t('moveForm.submit')}>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">{t('moveForm.assets')} *</legend>
        {ids.length > 0 && (
          <ul className="mb-2 divide-y divide-rule rounded-md border border-rule">
            {ids.map((id, i) => {
              const a = assets[i]?.data
              return (
                <li key={id} className="flex items-center gap-3 px-3 py-2 text-sm">
                  <span className="min-w-0 flex-1">
                    <span className="code font-bold">{a?.assetTag ?? '…'}</span> <span className="text-ink-2">{a?.assetName}</span>
                    <span className="block truncate text-xs text-ink-2">
                      {t('movement.from')}: {[a?.location?.locationName, a?.assignedTo?.fullName].filter(Boolean).join(' · ') || t('movement.notSet')}
                    </span>
                  </span>
                  {!assetId && (
                    <button
                      type="button"
                      className="btn btn-ghost h-7 w-7 px-0"
                      aria-label={t('moveForm.remove', { tag: a?.assetTag ?? '' })}
                      onClick={() => form.setValue('assetIds', ids.filter((x) => x !== id), { shouldValidate: true })}
                    >
                      <X size={14} />
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        )}
        {!assetId && ids.length < 100 && (
          <EntityPicker
            kind="asset"
            label={ids.length ? t('moveForm.addAnother') : t('moveForm.pickAsset')}
            value={adding}
            exclude={ids}
            onChange={(id) => {
              setAdding(undefined)
              if (id) form.setValue('assetIds', [...ids, id], { shouldValidate: true })
            }}
            error={errors.assetIds && t('validation.required')}
          />
        )}
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <Controller
          control={form.control}
          name="toLocationId"
          render={({ field }) => <EntityPicker kind="location" label={t('movements.toLocation')} value={field.value} onChange={field.onChange} />}
        />
        <Controller
          control={form.control}
          name="toUserId"
          render={({ field }) => <EntityPicker kind="user" label={t('movements.toUser')} value={field.value} onChange={field.onChange} />}
        />
      </div>
      <p className="text-xs text-ink-2">{t('moveForm.destinationHint')}</p>

      <TranslationFields legend={t('moveForm.notes')} autoTranslate={false} fields={[{ name: 'notes', label: t('moveForm.notes'), multiline: true, max: 2000 }]} />
    </FormDialog>
  )
}
