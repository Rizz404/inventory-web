import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { toFormData } from '@/api/client'
import { api } from '@/api/resources'
import type { Category } from '@/api/types'
import { EntityPicker } from '@/components/EntityPicker'
import { Field } from '@/components/Field'
import { FormDialog } from '@/components/FormDialog'
import { ImageField } from '@/components/ImageField'
import { TranslationFields } from '@/components/TranslationFields'
import { UniqueHint } from '@/components/UniqueHint'
import { useErrorMessage } from '@/lib/errors'
import { applyServerErrors, fieldError } from '@/lib/formErrors'
import { useInvalidate } from '@/lib/mutations'
import { translationsSchema } from '@/lib/schema'
import { fromTranslations, toTranslations, toTranslationUpdates } from '@/lib/translations'
import { LIMITS } from '@/lib/upload'
import { useUniqueCheck } from '@/lib/useUniqueCheck'

const TR = { categoryName: { max: 100 }, description: { max: 2000 } }

const schema = z.object({
  parentId: z.string().optional(),
  categoryCode: z.string().trim().min(1).max(20),
  translations: translationsSchema(TR, 'categoryName'),
})
type Values = z.infer<typeof schema>

/**
 * Create or edit a category (CAT-2). With an image the request is multipart and `translations`
 * travels as a JSON string field (FND-2); without one it stays JSON.
 */
export function CategoryForm({ category, onClose }: { category?: Category; onClose: () => void }) {
  const { t } = useTranslation()
  const message = useErrorMessage()
  const invalidate = useInvalidate()
  const [error, setError] = useState<string | null>(null)
  const [image, setImage] = useState<File | null | undefined>(undefined)
  const initial = fromTranslations(['categoryName', 'description'], category?.translations)
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { parentId: category?.parentId ?? undefined, categoryCode: category?.categoryCode ?? '', translations: initial },
  })
  const { errors } = form.formState
  const code = useWatch({ control: form.control, name: 'categoryCode' })
  const unique = useUniqueCheck('categoryCode', code, (v) => api.categories.codeExists(v), category?.categoryCode)

  async function onSubmit(v: Values) {
    setError(null)
    if (unique.taken) return form.setError('categoryCode', { type: 'server', message: t('form.taken') })
    const translations = category ? toTranslationUpdates(v.translations, initial) : toTranslations(v.translations, 'categoryName')
    const fields = {
      // On edit an empty parentId moves the category to the top level; on create it is omitted.
      parentId: v.parentId || (category?.parentId ? '' : undefined),
      categoryCode: v.categoryCode,
      translations: translations.length ? translations : undefined,
      // Explicit "" asks the backend to delete the stored image.
      imageUrl: image === null ? '' : undefined,
    }
    try {
      const body = image instanceof File ? toFormData(fields, { image }) : fields
      if (category) await api.categories.update(category.id, body as Parameters<typeof api.categories.update>[1])
      else await api.categories.create(body as Parameters<typeof api.categories.create>[0])
      await invalidate('categories')
      onClose()
    } catch (e) {
      const rest = applyServerErrors(e, form.setError, ['parentId', 'categoryCode', 'categoryName', 'description'])
      setError(rest[0] ?? message(e))
    }
  }

  return (
    <FormDialog title={category ? t('categoryForm.edit', { code: category.categoryCode }) : t('categoryForm.new')} form={form} onSubmit={onSubmit} onClose={onClose} error={error}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Field label={`${t('categories.code')} *`} error={fieldError(errors.categoryCode, t('validation.required'))}>
            <input className="field code uppercase" maxLength={20} autoComplete="off" {...form.register('categoryCode')} />
          </Field>
          <UniqueHint {...unique} />
        </div>
        <Controller
          control={form.control}
          name="parentId"
          render={({ field }) => (
            <EntityPicker
              kind="category"
              label={t('categories.parent')}
              hint={t('categoryForm.parentHint')}
              value={field.value}
              onChange={field.onChange}
              // A category cannot be its own parent (the backend also rejects descendants).
              exclude={category ? [category.id] : []}
            />
          )}
        />
      </div>
      <ImageField label={t('categories.image')} current={category?.imageUrl} value={image} onChange={setImage} max={LIMITS.image} />
      <TranslationFields
        legend={t('form.translations')}
        fields={[
          { name: 'categoryName', label: t('categories.name'), max: 100, required: true },
          { name: 'description', label: t('categories.description'), multiline: true, max: 2000 },
        ]}
      />
    </FormDialog>
  )
}
