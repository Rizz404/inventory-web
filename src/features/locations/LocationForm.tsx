import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { api } from '@/api/resources'
import type { Location } from '@/api/types'
import { Field } from '@/components/Field'
import { MapView } from '@/components/map/MapView'
import { FormDialog } from '@/components/FormDialog'
import { TranslationFields } from '@/components/TranslationFields'
import { UniqueHint } from '@/components/UniqueHint'
import { useErrorMessage } from '@/lib/errors'
import { applyServerErrors, fieldError } from '@/lib/formErrors'
import { useInvalidate } from '@/lib/mutations'
import { translationsSchema } from '@/lib/schema'
import { fromTranslations, toTranslations, toTranslationUpdates } from '@/lib/translations'
import { useUniqueCheck } from '@/lib/useUniqueCheck'

const TR = { locationName: { max: 100 } }

const coord = (min: number, max: number) =>
  z
    .union([z.literal(''), z.coerce.number().min(min).max(max)])
    .optional()
    .transform((v) => (v === '' || v === undefined ? undefined : v))

const locationSchema = z
  .object({
    locationCode: z.string().trim().min(1).max(20),
    building: z.string().trim().max(100),
    floor: z.string().trim().max(20),
    latitude: coord(-90, 90),
    longitude: coord(-180, 180),
    translations: translationsSchema(TR, 'locationName'),
  })
  .refine((v) => (v.latitude === undefined) === (v.longitude === undefined), { path: ['longitude'], message: 'pair' })

type Input = z.input<typeof locationSchema>
type Output = z.output<typeof locationSchema>

/** Create or edit a location (LOC-2). Coordinates are typed here; the map picker arrives with Leaflet. */
export function LocationForm({ location, onClose, onSaved }: { location?: Location; onClose: () => void; onSaved?: (l: Location) => void }) {
  const { t } = useTranslation()
  const message = useErrorMessage()
  const invalidate = useInvalidate()
  const [error, setError] = useState<string | null>(null)
  const initial = fromTranslations(['locationName'], location?.translations)
  const form = useForm<Input, unknown, Output>({
    resolver: zodResolver(locationSchema),
    defaultValues: {
      locationCode: location?.locationCode ?? '',
      building: location?.building ?? '',
      floor: location?.floor ?? '',
      latitude: location?.latitude ?? '',
      longitude: location?.longitude ?? '',
      translations: initial,
    },
  })
  const { errors } = form.formState
  const [code, lat, lng] = useWatch({ control: form.control, name: ['locationCode', 'latitude', 'longitude'] })
  const picked = lat !== '' && lng !== '' && lat != null && lng != null && Number.isFinite(Number(lat)) && Number.isFinite(Number(lng)) ? { lat: Number(lat), lng: Number(lng) } : null
  const unique = useUniqueCheck('locationCode', code, (v) => api.locations.codeExists(v), location?.locationCode)

  async function onSubmit(v: Output) {
    setError(null)
    if (unique.taken) return form.setError('locationCode', { type: 'server', message: t('form.taken') })
    const base = {
      locationCode: v.locationCode,
      building: v.building || (location?.building ? '' : undefined),
      floor: v.floor || (location?.floor ? '' : undefined),
      latitude: v.latitude,
      longitude: v.longitude,
    }
    try {
      const res = location
        ? await api.locations.update(location.id, { ...base, translations: toTranslationUpdates(v.translations, initial) })
        : await api.locations.create({ ...base, translations: toTranslations(v.translations, 'locationName') as { langCode: string; locationName: string }[] })
      await invalidate('locations')
      onSaved?.(res.data)
      onClose()
    } catch (e) {
      const rest = applyServerErrors(e, form.setError, ['locationCode', 'building', 'floor', 'latitude', 'longitude', 'locationName'])
      setError(rest[0] ?? message(e))
    }
  }

  return (
    <FormDialog
      title={location ? t('locations.edit', { code: location.locationCode }) : t('locations.new')}
      form={form}
      onSubmit={onSubmit}
      onClose={onClose}
      error={error}
      size="md"
    >
      <Field label={`${t('locations.code')} *`} error={fieldError(errors.locationCode, t('validation.required'))}>
        <input className="field code uppercase" autoComplete="off" maxLength={20} {...form.register('locationCode')} />
      </Field>
      <UniqueHint {...unique} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t('locations.building')} error={errors.building && t('validation.max', { count: 100 })}>
          <input className="field" maxLength={100} {...form.register('building')} />
        </Field>
        <Field label={t('locations.floor')} error={errors.floor && t('validation.max', { count: 20 })}>
          <input className="field" maxLength={20} {...form.register('floor')} />
        </Field>
      </div>
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-1.5 text-sm font-medium">{t('locations.coordinates')}</legend>
        <Field label={t('locations.latitude')} error={errors.latitude && t('locations.latitudeRange')}>
          <input type="number" step="any" inputMode="decimal" className="field" placeholder="-6.2088" {...form.register('latitude')} />
        </Field>
        <Field
          label={t('locations.longitude')}
          error={errors.longitude && (errors.longitude.message === 'pair' ? t('locations.coordinatePair') : t('locations.longitudeRange'))}
        >
          <input type="number" step="any" inputMode="decimal" className="field" placeholder="106.8456" {...form.register('longitude')} />
        </Field>
      </fieldset>
      <div>
        <MapView
          label={t('map.pickerLabel')}
          height={240}
          picked={picked}
          onPick={(p) => {
            form.setValue('latitude', p.lat, { shouldDirty: true, shouldValidate: true })
            form.setValue('longitude', p.lng, { shouldDirty: true, shouldValidate: true })
          }}
        />
        <p className="mt-1 text-xs text-ink-2">{t('map.pickerHint')}</p>
      </div>
      <TranslationFields legend={t('locations.name')} fields={[{ name: 'locationName', label: t('locations.name'), max: 100, required: true }]} />
    </FormDialog>
  )
}
