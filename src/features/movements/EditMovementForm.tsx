import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { api } from '@/api/resources'
import type { AssetMovement } from '@/api/types'
import { EntityPicker } from '@/components/EntityPicker'
import { FormDialog } from '@/components/FormDialog'
import { TranslationFields } from '@/components/TranslationFields'
import { useErrorMessage } from '@/lib/errors'
import { applyServerErrors } from '@/lib/formErrors'
import { useInvalidate } from '@/lib/mutations'
import { fromTranslations, toTranslationUpdates } from '@/lib/translations'
import { notesSchema } from './notesSchema'

const schema = z.object({
  toLocationId: z.string().optional(),
  toUserId: z.string().optional(),
  translations: notesSchema,
})
type Values = z.infer<typeof schema>

/**
 * Correct the latest movement of an asset (MOV-3): destination and notes. Asset and origin are
 * fixed by the backend. Editing an older movement would rewrite history, so the UI offers it only
 * for the most recent one.
 */
export function EditMovementForm({ movement: m, onClose }: { movement: AssetMovement; onClose: () => void }) {
  const { t } = useTranslation()
  const message = useErrorMessage()
  const invalidate = useInvalidate()
  const [error, setError] = useState<string | null>(null)
  const initial = fromTranslations(['notes'], m.translations ?? (m.notes ? [{ langCode: 'en-US', notes: m.notes }] : []))
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { toLocationId: m.toLocationId ?? undefined, toUserId: m.toUserId ?? undefined, translations: initial },
  })

  async function onSubmit(v: Values) {
    setError(null)
    if (!v.toLocationId && !v.toUserId) return setError(t('moveForm.needDestination'))
    const sameLocation = v.toLocationId === (m.toLocationId ?? undefined)
    const sameUser = v.toUserId === (m.toUserId ?? undefined)
    const notes = toTranslationUpdates(v.translations, initial)
    if (sameLocation && sameUser && notes.length === 0) return onClose()
    try {
      await api.movements.update(m.id, {
        // Unchanged destination fields are omitted: the backend rejects a "change" to the same place.
        toLocationId: sameLocation ? undefined : v.toLocationId,
        toUserId: sameUser ? undefined : v.toUserId,
        translations: notes.length ? notes : undefined,
      })
      await invalidate('movements')
      onClose()
    } catch (e) {
      const rest = applyServerErrors(e, form.setError, ['toLocationId', 'toUserId'])
      setError(rest[0] ?? message(e))
    }
  }

  return (
    <FormDialog title={t('moveForm.editTitle', { tag: m.asset?.assetTag ?? '' })} form={form} onSubmit={onSubmit} onClose={onClose} error={error}>
      <p className="text-sm text-ink-2">
        {t('movement.from')}: {[m.fromLocation?.locationName, m.fromUser?.fullName].filter(Boolean).join(' · ') || t('movement.notSet')}
      </p>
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
      <TranslationFields legend={t('moveForm.notes')} autoTranslate={false} fields={[{ name: 'notes', label: t('moveForm.notes'), multiline: true, max: 2000 }]} />
    </FormDialog>
  )
}
