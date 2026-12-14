import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useId, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { PRIORITIES } from '@/api/enums'
import { api } from '@/api/resources'
import { EntityPicker } from '@/components/EntityPicker'
import { Field } from '@/components/Field'
import { FormDialog } from '@/components/FormDialog'
import { TranslationFields } from '@/components/TranslationFields'
import { useErrorMessage } from '@/lib/errors'
import { applyServerErrors } from '@/lib/formErrors'
import { useInvalidate } from '@/lib/mutations'
import { translationsSchema } from '@/lib/schema'
import { emptyTranslations, toTranslations } from '@/lib/translations'

const TR = { title: { max: 200 }, description: { max: 5000 } }

const schema = z.object({
  assetId: z.string().min(1),
  issueType: z.string().trim().min(1).max(50),
  priority: z.enum(PRIORITIES),
  translations: translationsSchema(TR, 'title'),
})
type Values = z.infer<typeof schema>

/** Report a problem with an asset (ISS-2). Any role; opens the new report afterwards. */
export function IssueReportForm({ assetId, onClose }: { assetId?: string; onClose: () => void }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const message = useErrorMessage()
  const invalidate = useInvalidate()
  const listId = useId()
  const [error, setError] = useState<string | null>(null)
  // Suggestions come from the types already in use (statistics byType).
  const types = useQuery({
    queryKey: ['stats', 'issues'],
    queryFn: () => api.issues.statistics(),
    select: (r) => Object.keys(r.data.byType.types ?? {}).sort(),
    staleTime: 5 * 60_000,
  })
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { assetId: assetId ?? '', issueType: '', priority: 'Medium', translations: emptyTranslations(['title', 'description']) },
  })
  const { errors } = form.formState

  async function onSubmit(v: Values) {
    setError(null)
    try {
      const res = await api.issues.create({
        assetId: v.assetId,
        issueType: v.issueType,
        priority: v.priority,
        translations: toTranslations(v.translations, 'title') as { langCode: string; title: string; description?: string }[],
      })
      await invalidate('issues')
      onClose()
      // The create response is localised in id-ID (gap B5); the detail page refetches in the UI language.
      await navigate({ to: '/issues/$id', params: { id: res.data.id } })
    } catch (e) {
      const rest = applyServerErrors(e, form.setError, ['assetId', 'issueType', 'priority', 'title', 'description'])
      setError(rest[0] ?? message(e))
    }
  }

  return (
    <FormDialog title={t('issueForm.title')} form={form} onSubmit={onSubmit} onClose={onClose} error={error} submitLabel={t('issueForm.submit')}>
      <Controller
        control={form.control}
        name="assetId"
        render={({ field }) => (
          <EntityPicker
            kind="asset"
            label={t('issues.asset')}
            required
            value={field.value || undefined}
            onChange={(v) => field.onChange(v ?? '')}
            disabled={!!assetId}
            error={errors.assetId && t('validation.required')}
          />
        )}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={`${t('issues.type')} *`} hint={t('issueForm.typeHint')} error={errors.issueType && (errors.issueType.message || t('validation.required'))}>
          <input className="field" list={listId} maxLength={50} autoComplete="off" {...form.register('issueType')} />
        </Field>
        <datalist id={listId}>
          {(types.data ?? []).map((type) => (
            <option key={type} value={type} />
          ))}
        </datalist>
        <Field label={`${t('issues.priority')} *`}>
          <select className="field" {...form.register('priority')}>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {t(`priority.${p}`)}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <TranslationFields
        legend={t('issueForm.details')}
        fields={[
          { name: 'title', label: t('issueForm.summary'), max: 200, required: true },
          { name: 'description', label: t('issue.description'), multiline: true, max: 5000 },
        ]}
      />
    </FormDialog>
  )
}
