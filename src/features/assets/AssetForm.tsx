import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from '@tanstack/react-router'
import { Sparkles } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { ASSET_STATUSES, CONDITIONS } from '@/api/enums'
import { api } from '@/api/resources'
import type { Asset } from '@/api/types'
import { EntityPicker } from '@/components/EntityPicker'
import { Field } from '@/components/Field'
import { FormDialog } from '@/components/FormDialog'
import { UniqueHint } from '@/components/UniqueHint'
import { useErrorMessage } from '@/lib/errors'
import { applyServerErrors, fieldError } from '@/lib/formErrors'
import { useInvalidate } from '@/lib/mutations'
import { useUniqueCheck } from '@/lib/useUniqueCheck'
import { ASSET_FIELD_MAP, assetSchema, type AssetInput, type AssetOutput } from './schema'

const FIELDS = ['assetTag', 'assetName', 'categoryId', 'brand', 'model', 'serialNumber', 'purchaseDate', 'purchasePrice', 'vendorName', 'warrantyEnd', 'locationId', 'assignedTo']

/**
 * Create or edit an asset (AST-2). The backend requires a new tag and a new Data Matrix image when
 * the category changes, so the category is locked on edit until client-side Data Matrix encoding
 * ships (Session 3).
 */
/**
 * generate-tag only looks at the chosen category's own tags, but tags are unique across all
 * categories (backend gap B17). Step forward until `check/tag` reports a free one.
 */
async function firstFreeTag(code: string, start: number) {
  for (let n = start; n < start + 50; n++) {
    const tag = `${code}-${String(n).padStart(5, '0')}`
    if (!(await api.assets.tagExists(tag)).data.exists) return tag
  }
  return `${code}-${String(start).padStart(5, '0')}`
}

export function AssetForm({
  asset,
  onClose,
  matrixSlot,
  buildBody,
}: {
  asset?: Asset
  onClose: () => void
  /** Optional Data Matrix preview/controls rendered under the tag (Session 3). */
  matrixSlot?: (values: { assetTag: string; categoryId: string }) => ReactNode
  /** Override the request body (e.g. multipart with a generated Data Matrix image). */
  buildBody?: (values: AssetOutput, payload: Record<string, unknown>) => Promise<Record<string, unknown> | FormData>
}) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const message = useErrorMessage()
  const invalidate = useInvalidate()
  const [error, setError] = useState<string | null>(null)
  const [suggesting, setSuggesting] = useState(false)
  const form = useForm<AssetInput, unknown, AssetOutput>({
    resolver: zodResolver(assetSchema),
    defaultValues: {
      assetTag: asset?.assetTag ?? '',
      assetName: asset?.assetName ?? '',
      categoryId: asset?.categoryId ?? '',
      brand: asset?.brand ?? '',
      model: asset?.model ?? '',
      serialNumber: asset?.serialNumber ?? '',
      purchaseDate: asset?.purchaseDate?.slice(0, 10) ?? '',
      purchasePrice: asset?.purchasePrice ?? '',
      vendorName: asset?.vendorName ?? '',
      warrantyEnd: asset?.warrantyEnd?.slice(0, 10) ?? '',
      status: asset?.status ?? 'Active',
      condition: asset?.condition ?? 'Good',
      locationId: asset?.locationId ?? undefined,
      assignedTo: asset?.assignedToId ?? undefined,
    },
  })
  const { errors } = form.formState
  const [tag, serial, categoryId] = useWatch({ control: form.control, name: ['assetTag', 'serialNumber', 'categoryId'] })
  const tagCheck = useUniqueCheck('assetTag', tag, (v) => api.assets.tagExists(v), asset?.assetTag)
  const serialCheck = useUniqueCheck('serial', serial, (v) => api.assets.serialExists(v), asset?.serialNumber)
  const categoryLocked = !!asset && !buildBody

  async function suggestTag() {
    if (!categoryId) return form.setError('categoryId', { type: 'manual', message: t('assetForm.pickCategoryFirst') })
    setSuggesting(true)
    try {
      const res = await api.assets.generateTag(categoryId)
      form.setValue('assetTag', await firstFreeTag(res.data.categoryCode, res.data.nextIncrement), { shouldDirty: true, shouldValidate: true })
    } catch (e) {
      setError(message(e))
    } finally {
      setSuggesting(false)
    }
  }

  async function onSubmit(v: AssetOutput) {
    setError(null)
    if (tagCheck.taken) return form.setError('assetTag', { type: 'server', message: t('form.taken') })
    if (serialCheck.taken) return form.setError('serialNumber', { type: 'server', message: t('form.taken') })
    const payload: Record<string, unknown> = {
      ...v,
      locationId: v.locationId || undefined,
      assignedTo: v.assignedTo || undefined,
    }
    if (asset) {
      // Cleared fields: the backend nulls empty location and holder and stores empty text as given.
      // Dates cannot be cleared: the validator rejects "" before the mapper's clear branch (gap B18).
      const cleared = (now: unknown, before: unknown) => (now === undefined || now === '') && before != null && before !== ''
      if (cleared(v.brand, asset.brand)) payload.brand = ''
      if (cleared(v.model, asset.model)) payload.model = ''
      if (cleared(v.vendorName, asset.vendorName)) payload.vendorName = ''
      if (cleared(v.locationId, asset.locationId)) payload.locationId = ''
      if (cleared(v.assignedTo, asset.assignedToId)) payload.assignedTo = ''
      // Unchanged tag and category are left out so the backend's category-change rule is not triggered.
      if (v.assetTag === asset.assetTag) delete payload.assetTag
      if (v.categoryId === asset.categoryId) delete payload.categoryId
    }
    try {
      const body = buildBody ? await buildBody(v, payload) : payload
      const res = asset
        ? await api.assets.update(asset.id, body as Parameters<typeof api.assets.update>[1])
        : await api.assets.create(body as Parameters<typeof api.assets.create>[0])
      await invalidate('assets')
      onClose()
      if (!asset) await navigate({ to: '/assets/$id', params: { id: res.data.id } })
    } catch (e) {
      const rest = applyServerErrors(e, form.setError, FIELDS, ASSET_FIELD_MAP)
      setError(rest[0] ?? message(e))
    }
  }

  return (
    <FormDialog title={asset ? t('assetForm.edit', { tag: asset.assetTag }) : t('assetForm.new')} form={form} onSubmit={onSubmit} onClose={onClose} error={error}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Controller
          control={form.control}
          name="categoryId"
          render={({ field }) => (
            <EntityPicker
              kind="category"
              label={t('assets.category')}
              required
              disabled={categoryLocked}
              hint={categoryLocked ? t('assetForm.categoryLocked') : undefined}
              value={field.value || undefined}
              onChange={(v) => field.onChange(v ?? '')}
              error={fieldError(errors.categoryId, t('validation.required'))}
            />
          )}
        />
        <div>
          <label htmlFor="asset-tag" className="mb-1.5 block text-sm font-medium">
            {t('assets.tag')} *
          </label>
          <div className="flex gap-2">
            <input
              id="asset-tag"
              className="field code uppercase"
              maxLength={50}
              autoComplete="off"
              aria-invalid={errors.assetTag ? true : undefined}
              aria-describedby={errors.assetTag ? 'asset-tag-err' : undefined}
              {...form.register('assetTag', { setValueAs: (v: string) => v.toUpperCase() })}
            />
            <button type="button" className="btn shrink-0" onClick={suggestTag} disabled={suggesting} title={t('assetForm.suggestHint')}>
              <Sparkles size={15} aria-hidden />
              {t('assetForm.suggest')}
            </button>
          </div>
          {errors.assetTag && (
            <p id="asset-tag-err" className="mt-1 text-sm text-danger">
              {fieldError(errors.assetTag, t('validation.required'))}
            </p>
          )}
          <UniqueHint {...tagCheck} />
        </div>
      </div>
      {matrixSlot?.({ assetTag: tag, categoryId })}

      <Field label={`${t('assetForm.name')} *`} error={errors.assetName && t('validation.required')}>
        <input className="field" maxLength={200} {...form.register('assetName')} />
      </Field>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label={t('assets.brand')}>
          <input className="field" maxLength={100} {...form.register('brand')} />
        </Field>
        <Field label={t('assets.model')}>
          <input className="field" maxLength={100} {...form.register('model')} />
        </Field>
        <div>
          <Field label={t('assets.serial')} error={fieldError(errors.serialNumber, t('validation.max', { count: 100 }))}>
            <input className="field code" maxLength={100} autoComplete="off" {...form.register('serialNumber')} />
          </Field>
          <UniqueHint {...serialCheck} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t('assets.status')}>
          <select className="field" {...form.register('status')}>
            {ASSET_STATUSES.map((v) => (
              <option key={v} value={v}>
                {t(`assetStatus.${v}`)}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t('assets.condition')}>
          <select className="field" {...form.register('condition')}>
            {CONDITIONS.map((v) => (
              <option key={v} value={v}>
                {t(`condition.${v}`)}
              </option>
            ))}
          </select>
        </Field>
        <Controller
          control={form.control}
          name="locationId"
          render={({ field }) => <EntityPicker kind="location" label={t('assets.location')} value={field.value} onChange={field.onChange} />}
        />
        <Controller
          control={form.control}
          name="assignedTo"
          render={({ field }) => <EntityPicker kind="user" label={t('assets.holder')} value={field.value} onChange={field.onChange} />}
        />
      </div>
      {asset && <p className="text-xs text-ink-2">{t('assetForm.moveHint')}</p>}

      <fieldset className="grid gap-4 rounded-md border border-rule p-3 sm:grid-cols-2">
        <legend className="px-1 text-sm font-medium">{t('assetForm.purchase')}</legend>
        <Field label={t('assets.purchaseDate')}>
          <input type="date" className="field" {...form.register('purchaseDate')} />
        </Field>
        <Field label={t('assets.purchasePrice')} error={errors.purchasePrice && t('scheduleForm.positive')}>
          <input type="number" min="0" step="0.01" inputMode="decimal" className="field" {...form.register('purchasePrice')} />
        </Field>
        <Field label={t('assets.vendor')}>
          <input className="field" maxLength={150} {...form.register('vendorName')} />
        </Field>
        <Field label={t('assets.warrantyEnd')} error={errors.warrantyEnd && t('assetForm.warrantyAfter')}>
          <input type="date" className="field" {...form.register('warrantyEnd')} />
        </Field>
      </fieldset>
    </FormDialog>
  )
}
