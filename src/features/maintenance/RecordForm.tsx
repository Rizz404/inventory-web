import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { RESULTS } from '@/api/enums'
import { api } from '@/api/resources'
import type { MaintenanceRecord } from '@/api/types'
import { EntityPicker } from '@/components/EntityPicker'
import { Field } from '@/components/Field'
import { FormDialog } from '@/components/FormDialog'
import { TranslationFields } from '@/components/TranslationFields'
import { formatDate } from '@/format'
import { useErrorMessage } from '@/lib/errors'
import { applyServerErrors } from '@/lib/formErrors'
import { today } from '@/lib/list'
import { useInvalidate } from '@/lib/mutations'
import { optionalDate, optionalPositive, requiredDate, translationsSchema } from '@/lib/schema'
import { emptyTranslations, fromTranslations, toTranslations, toTranslationUpdates } from '@/lib/translations'

const TR = { title: { max: 200 }, notes: { max: 5000 } }

const schema = z
  .object({
    assetId: z.string().min(1),
    scheduleId: z.string(),
    maintenanceDate: requiredDate,
    completionDate: optionalDate,
    durationMinutes: optionalPositive.refine((n) => n === undefined || Number.isInteger(n)),
    performer: z.enum(['user', 'vendor']),
    performedByUser: z.string().optional(),
    performedByVendor: z.string().trim().max(150),
    result: z.enum(RESULTS),
    actualCost: optionalPositive,
    completeSchedule: z.boolean(),
    translations: translationsSchema(TR, 'title'),
  })
  .refine((v) => !v.completionDate || v.completionDate >= v.maintenanceDate, { path: ['completionDate'], message: 'order' })
  .refine((v) => v.performer !== 'vendor' || v.performedByVendor.length > 0, { path: ['performedByVendor'], message: 'required' })

type Input = z.input<typeof schema>
type Output = z.output<typeof schema>

/**
 * Record maintenance work (MNT-5). Saving a record does not complete or advance its schedule
 * (backend gap B10); the optional checkbox sends that as a second, explicit PATCH.
 */
export function RecordForm({ record, assetId, scheduleId, onClose }: { record?: MaintenanceRecord; assetId?: string; scheduleId?: string; onClose: () => void }) {
  const { t } = useTranslation()
  const message = useErrorMessage()
  const invalidate = useInvalidate()
  const [error, setError] = useState<string | null>(null)
  // Set once the record is saved, so a failed follow-up PATCH never creates a second record on retry.
  const [savedId, setSavedId] = useState<string | null>(record?.id ?? null)
  const initial = fromTranslations(['title', 'notes'], record?.translations)
  const form = useForm<Input, unknown, Output>({
    resolver: zodResolver(schema),
    defaultValues: {
      assetId: record?.assetId ?? assetId ?? '',
      scheduleId: record?.scheduleId ?? scheduleId ?? '',
      maintenanceDate: record?.maintenanceDate.slice(0, 10) ?? today(),
      completionDate: record?.completionDate?.slice(0, 10) ?? '',
      durationMinutes: record?.durationMinutes ?? '',
      performer: record?.performedByVendor && !record.performedByUserId ? 'vendor' : 'user',
      performedByUser: record?.performedByUserId ?? undefined,
      performedByVendor: record?.performedByVendor ?? '',
      result: record?.result ?? 'Success',
      actualCost: record?.actualCost ?? '',
      completeSchedule: false,
      translations: record ? initial : emptyTranslations(['title', 'notes']),
    },
  })
  const { errors } = form.formState
  const [asset, schedule, performer] = useWatch({ control: form.control, name: ['assetId', 'scheduleId', 'performer'] })

  // Only schedules of the chosen asset are valid (backend: "schedule does not belong to the given asset").
  const schedules = useQuery({
    queryKey: ['schedules', 'list', { assetId: asset, limit: 100 }],
    queryFn: () => api.schedules.list({ assetId: asset, limit: 100, sortBy: 'nextScheduledDate', sortOrder: 'asc' }),
    enabled: !!asset,
    select: (r) => r.data ?? [],
  })
  const chosen = schedules.data?.find((s) => s.id === schedule)

  async function onSubmit(v: Output) {
    setError(null)
    const body = {
      // Empty unlinks the schedule on edit (the backend nulls "").
      scheduleId: v.scheduleId || (record?.scheduleId ? '' : undefined),
      maintenanceDate: v.maintenanceDate,
      completionDate: v.completionDate,
      durationMinutes: v.durationMinutes,
      // Omitting the performer makes the backend record the current user.
      performedByUser: v.performer === 'user' ? v.performedByUser : record?.performedByUserId ? '' : undefined,
      performedByVendor: v.performer === 'vendor' ? v.performedByVendor : record?.performedByVendor ? '' : undefined,
      result: v.result,
      actualCost: v.actualCost,
    }
    try {
      if (record) {
        const tr = toTranslationUpdates(v.translations, initial)
        await api.records.update(record.id, { ...body, translations: tr.length ? (tr as { langCode: string; title: string }[]) : undefined })
      } else if (!savedId) {
        const created = await api.records.create({
          ...body,
          assetId: v.assetId,
          translations: toTranslations(v.translations, 'title') as { langCode: string; title: string; notes?: string }[],
        })
        setSavedId(created.data.id)
        await invalidate('records')
      }
      if (v.completeSchedule && v.scheduleId) await api.schedules.update(v.scheduleId, { state: 'Completed' })
      await invalidate('records')
      onClose()
    } catch (e) {
      const rest = applyServerErrors(e, form.setError, ['maintenanceDate', 'completionDate', 'durationMinutes', 'performedByVendor', 'result', 'actualCost', 'title', 'notes'], {
        ScheduleID: 'scheduleId',
      })
      setError(rest[0] ?? message(e))
    }
  }

  return (
    <FormDialog title={record ? t('recordForm.edit') : t('recordForm.new')} form={form} onSubmit={onSubmit} onClose={onClose} error={error}>
      <Controller
        control={form.control}
        name="assetId"
        render={({ field }) => (
          <EntityPicker
            kind="asset"
            label={t('maintenance.asset')}
            required
            disabled={!!record || !!assetId}
            value={field.value || undefined}
            onChange={(v) => {
              field.onChange(v ?? '')
              form.setValue('scheduleId', '')
            }}
            error={errors.assetId && t('validation.required')}
          />
        )}
      />
      <Field label={t('maintenance.schedule')} hint={t('recordForm.scheduleHint')}>
        <select className="field" disabled={!asset} {...form.register('scheduleId')}>
          <option value="">{t('recordForm.noSchedule')}</option>
          {(schedules.data ?? []).map((s) => (
            <option key={s.id} value={s.id}>
              {s.title} · {formatDate(s.nextScheduledDate)} · {t(`scheduleState.${s.state}`)}
            </option>
          ))}
        </select>
      </Field>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label={`${t('maintenance.date')} *`} error={errors.maintenanceDate && t('validation.required')}>
          <input type="date" className="field" {...form.register('maintenanceDate')} />
        </Field>
        <Field label={t('recordForm.completed')} error={errors.completionDate && t('recordForm.completedAfter')}>
          <input type="date" className="field" {...form.register('completionDate')} />
        </Field>
        <Field label={t('recordForm.duration')} error={errors.durationMinutes && t('scheduleForm.positive')}>
          <input type="number" min="1" step="1" inputMode="numeric" className="field" {...form.register('durationMinutes')} />
        </Field>
      </div>

      <fieldset className="space-y-3 rounded-md border border-rule p-3">
        <legend className="px-1 text-sm font-medium">{t('maintenance.performer')}</legend>
        <div className="flex flex-wrap gap-4 text-sm">
          <label className="flex items-center gap-2">
            <input type="radio" value="user" className="accent-ink" {...form.register('performer')} />
            {t('recordForm.byUser')}
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" value="vendor" className="accent-ink" {...form.register('performer')} />
            {t('recordForm.byVendor')}
          </label>
        </div>
        {performer === 'user' ? (
          <Controller
            control={form.control}
            name="performedByUser"
            render={({ field }) => (
              <EntityPicker kind="user" label={t('recordForm.person')} hint={t('recordForm.personHint')} value={field.value} onChange={field.onChange} />
            )}
          />
        ) : (
          <Field label={`${t('maintenance.vendor')} *`} error={errors.performedByVendor && t('validation.required')}>
            <input className="field" maxLength={150} {...form.register('performedByVendor')} />
          </Field>
        )}
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={`${t('maintenance.result')} *`}>
          <select className="field" {...form.register('result')}>
            {RESULTS.map((r) => (
              <option key={r} value={r}>
                {t(`maintenanceResult.${r}`)}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t('maintenance.cost')} error={errors.actualCost && t('scheduleForm.positive')}>
          <input type="number" min="0" step="0.01" inputMode="decimal" className="field" {...form.register('actualCost')} />
        </Field>
      </div>

      <TranslationFields
        legend={t('form.translations')}
        fields={[
          { name: 'title', label: t('maintenance.title'), max: 200, required: true },
          { name: 'notes', label: t('moveForm.notes'), multiline: true, max: 5000 },
        ]}
      />

      <div className="rounded-md bg-kraft-100 p-3 text-sm text-kraft-ink">
        <p>{t('recordForm.scheduleNote')}</p>
        {chosen && chosen.state !== 'Completed' && (
          <label className="mt-2 flex items-center gap-2 font-medium">
            <input type="checkbox" className="size-4 accent-ink" {...form.register('completeSchedule')} />
            {t('recordForm.alsoComplete', { title: chosen.title })}
          </label>
        )}
      </div>
    </FormDialog>
  )
}
