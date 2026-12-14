import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { INTERVAL_UNITS, MAINTENANCE_TYPES } from '@/api/enums'
import { api } from '@/api/resources'
import type { MaintenanceSchedule } from '@/api/types'
import { EntityPicker } from '@/components/EntityPicker'
import { Field } from '@/components/Field'
import { FormDialog } from '@/components/FormDialog'
import { TranslationFields } from '@/components/TranslationFields'
import { useErrorMessage } from '@/lib/errors'
import { applyServerErrors } from '@/lib/formErrors'
import { chunk, today } from '@/lib/list'
import { useInvalidate } from '@/lib/mutations'
import { optionalPositive, requiredDate, translationsSchema } from '@/lib/schema'
import { emptyTranslations, fromTranslations, toTranslations, toTranslationUpdates } from '@/lib/translations'

const TR = { title: { max: 200 }, description: { max: 5000 } }

const schema = z
  .object({
    assetIds: z.array(z.string()).min(1),
    maintenanceType: z.enum(MAINTENANCE_TYPES),
    isRecurring: z.boolean(),
    intervalValue: optionalPositive,
    intervalUnit: z.enum(INTERVAL_UNITS),
    nextScheduledDate: requiredDate,
    scheduledTime: z.string(),
    autoComplete: z.boolean(),
    estimatedCost: optionalPositive,
    translations: translationsSchema(TR, 'title'),
  })
  // Backend rule: recurring schedules need both interval value and unit.
  .refine((v) => !v.isRecurring || (v.intervalValue !== undefined && Number.isInteger(v.intervalValue)), { path: ['intervalValue'], message: 'interval' })

type Input = z.input<typeof schema>
type Output = z.output<typeof schema>

/**
 * Create a schedule for one or many assets (MNT-2) or edit one. One-off or recurring; the daily cron
 * advances recurring schedules and auto-completes when enabled.
 */
export function ScheduleForm({ schedule, assetId, onClose }: { schedule?: MaintenanceSchedule; assetId?: string; onClose: () => void }) {
  const { t } = useTranslation()
  const message = useErrorMessage()
  const invalidate = useInvalidate()
  const [error, setError] = useState<string | null>(null)
  const [adding, setAdding] = useState<string | undefined>()
  const initial = fromTranslations(['title', 'description'], schedule?.translations)
  const form = useForm<Input, unknown, Output>({
    resolver: zodResolver(schema),
    defaultValues: {
      assetIds: schedule ? [schedule.assetId] : assetId ? [assetId] : [],
      maintenanceType: schedule?.maintenanceType ?? 'Preventive',
      isRecurring: schedule?.isRecurring ?? false,
      intervalValue: schedule?.intervalValue ?? '',
      intervalUnit: schedule?.intervalUnit ?? 'Months',
      nextScheduledDate: schedule?.nextScheduledDate.slice(0, 10) ?? today(7),
      scheduledTime: schedule?.scheduledTime?.slice(0, 5) ?? '',
      autoComplete: schedule?.autoComplete ?? false,
      estimatedCost: schedule?.estimatedCost ?? '',
      translations: schedule ? initial : emptyTranslations(['title', 'description']),
    },
  })
  const { errors } = form.formState
  const [ids, recurring] = useWatch({ control: form.control, name: ['assetIds', 'isRecurring'] })
  const fixedAsset = !!schedule || !!assetId

  async function onSubmit(v: Output) {
    setError(null)
    const common = {
      maintenanceType: v.maintenanceType,
      isRecurring: v.isRecurring,
      intervalValue: v.isRecurring ? v.intervalValue : undefined,
      intervalUnit: v.isRecurring ? v.intervalUnit : undefined,
      nextScheduledDate: v.nextScheduledDate,
      scheduledTime: v.scheduledTime || (schedule?.scheduledTime ? '' : undefined),
      autoComplete: v.autoComplete,
      estimatedCost: v.estimatedCost,
    }
    try {
      if (schedule) {
        const tr = toTranslationUpdates(v.translations, initial)
        await api.schedules.update(schedule.id, { ...common, translations: tr.length ? tr : undefined })
      } else {
        const translations = toTranslations(v.translations, 'title') as { langCode: string; title: string; description?: string }[]
        const items = v.assetIds.map((a) => ({ ...common, assetId: a, translations }))
        if (items.length === 1) await api.schedules.create(items[0])
        else for (const part of chunk(items, 100)) await api.schedules.bulkCreate(part)
      }
      await invalidate('schedules')
      onClose()
    } catch (e) {
      const rest = applyServerErrors(e, form.setError, ['maintenanceType', 'intervalValue', 'intervalUnit', 'nextScheduledDate', 'estimatedCost', 'title', 'description'])
      setError(rest[0] ?? message(e))
    }
  }

  return (
    <FormDialog
      title={schedule ? t('scheduleForm.edit') : t('scheduleForm.new', { count: Math.max(ids.length, 1) })}
      form={form}
      onSubmit={onSubmit}
      onClose={onClose}
      error={error}
    >
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">{t('moveForm.assets')} *</legend>
        {fixedAsset ? (
          <AssetChips ids={ids} />
        ) : (
          <>
            <AssetChips ids={ids} onRemove={(id) => form.setValue('assetIds', ids.filter((x) => x !== id), { shouldValidate: true })} />
            {ids.length < 100 && (
              <EntityPicker
                kind="asset"
                label={ids.length ? t('moveForm.addAnother') : t('moveForm.pickAsset')}
                value={adding}
                exclude={ids}
                onChange={(id) => {
                  setAdding(undefined)
                  if (id) form.setValue('assetIds', [...ids, id], { shouldValidate: true })
                }}
                hint={t('scheduleForm.manyHint')}
                error={errors.assetIds && t('validation.required')}
              />
            )}
          </>
        )}
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={`${t('maintenance.type')} *`}>
          <select className="field" {...form.register('maintenanceType')}>
            {MAINTENANCE_TYPES.map((m) => (
              <option key={m} value={m}>
                {t(`maintenanceType.${m}`)}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t('maintenance.estimatedCost')} error={errors.estimatedCost && t('scheduleForm.positive')}>
          <input type="number" min="0" step="0.01" inputMode="decimal" className="field" {...form.register('estimatedCost')} />
        </Field>
        <Field label={`${t('maintenance.next')} *`} error={errors.nextScheduledDate && t('validation.required')}>
          <input type="date" className="field" {...form.register('nextScheduledDate')} />
        </Field>
        <Field label={t('scheduleForm.time')} hint={t('scheduleForm.timeHint')}>
          <input type="time" className="field" {...form.register('scheduledTime')} />
        </Field>
      </div>

      <fieldset className="space-y-3 rounded-md border border-rule p-3">
        <legend className="px-1 text-sm font-medium">{t('scheduleForm.repeat')}</legend>
        <Controller
          control={form.control}
          name="isRecurring"
          render={({ field }) => (
            <div role="radiogroup" aria-label={t('scheduleForm.repeat')} className="flex flex-wrap gap-4 text-sm">
              <label className="flex items-center gap-2">
                <input type="radio" name="isRecurring" className="accent-ink" checked={!field.value} onChange={() => field.onChange(false)} />
                {t('maintenance.oneOff')}
              </label>
              <label className="flex items-center gap-2">
                <input type="radio" name="isRecurring" className="accent-ink" checked={field.value} onChange={() => field.onChange(true)} />
                {t('scheduleForm.recurring')}
              </label>
            </div>
          )}
        />
        {recurring && (
          <div className="grid grid-cols-2 gap-3">
            <Field label={`${t('scheduleForm.every')} *`} error={errors.intervalValue && t('scheduleForm.interval')}>
              <input type="number" min="1" step="1" inputMode="numeric" className="field" {...form.register('intervalValue')} />
            </Field>
            <Field label={t('scheduleForm.unit')}>
              <select className="field" {...form.register('intervalUnit')}>
                {INTERVAL_UNITS.map((u) => (
                  <option key={u} value={u}>
                    {t(`intervalUnit.${u}`)}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        )}
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-0.5 size-4 accent-ink" {...form.register('autoComplete')} />
          <span>
            {t('scheduleForm.autoComplete')}
            <span className="block text-xs text-ink-2">{t('scheduleForm.autoCompleteHint')}</span>
          </span>
        </label>
      </fieldset>

      <TranslationFields
        legend={t('form.translations')}
        fields={[
          { name: 'title', label: t('maintenance.title'), max: 200, required: true },
          { name: 'description', label: t('issue.description'), multiline: true, max: 5000 },
        ]}
      />
    </FormDialog>
  )
}

function AssetChips({ ids, onRemove }: { ids: string[]; onRemove?: (id: string) => void }) {
  if (!ids.length) return null
  return (
    <ul className="mb-2 flex flex-wrap gap-1.5">
      {ids.map((id) => (
        <li key={id}>
          <AssetChip id={id} onRemove={onRemove && (() => onRemove(id))} />
        </li>
      ))}
    </ul>
  )
}

function AssetChip({ id, onRemove }: { id: string; onRemove?: () => void }) {
  const { t } = useTranslation()
  const q = useAssetSummary(id)
  return (
    <span className="inline-flex h-7 items-center gap-1 rounded-sm border border-rule-strong bg-label pr-1 pl-2 text-sm">
      <span className="code font-bold">{q?.assetTag ?? '…'}</span>
      {onRemove && (
        <button type="button" className="grid size-6 place-items-center rounded-sm hover:bg-kraft-100" aria-label={t('moveForm.remove', { tag: q?.assetTag ?? '' })} onClick={onRemove}>
          <X size={12} />
        </button>
      )}
    </span>
  )
}

function useAssetSummary(id: string) {
  // Shares the asset detail cache used across the app.
  return useQuery({ queryKey: ['assets', 'detail', id], queryFn: () => api.assets.get(id), select: (r) => r.data }).data
}
