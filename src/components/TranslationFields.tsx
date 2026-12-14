import { useId, useState } from 'react'
import { useFormContext, useWatch, type FieldValues, type Path } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { LANGS, type LangCode } from '@/api/types'
import { LANG_NAMES } from '@/i18n/names'
import { Tabs } from './Tabs'

export interface TranslationFieldDef {
  name: string
  label: string
  multiline?: boolean
  max?: number
  /** Required in the current UI language. */
  required?: boolean
}

/**
 * Tabbed `en-US / id-ID / ja-JP` field group (FND-5). Values live at `translations.<lang>.<field>`
 * in the surrounding react-hook-form. Only the current UI language is required; the backend fills
 * the others automatically a few seconds after save.
 */
export function TranslationFields({
  fields,
  legend,
  autoTranslate = true,
}: {
  fields: TranslationFieldDef[]
  legend: string
  /** False for data the backend does not auto-translate (movement notes). */
  autoTranslate?: boolean
}) {
  const { t, i18n } = useTranslation()
  const current = (LANGS.find((l) => l === i18n.language) ?? 'en-US') as LangCode
  const [lang, setLang] = useState<LangCode>(current)
  const id = useId()
  const { register, formState, control } = useFormContext<FieldValues>()
  const values = useWatch({ control, name: 'translations' }) as Record<LangCode, Record<string, string>> | undefined
  const errors = (formState.errors.translations ?? {}) as Record<string, Record<string, { message?: string }> | undefined>
  const filled = (l: LangCode) => fields.some((f) => values?.[l]?.[f.name]?.trim())

  return (
    <fieldset className="rounded-md border border-rule p-3">
      <legend className="px-1 text-sm font-medium">{legend}</legend>
      <Tabs
        id={`${id}-lang`}
        label={legend}
        value={lang}
        options={LANGS.map((l) => ({
          value: l,
          label: `${LANG_NAMES[l]}${l === current ? ' *' : filled(l) ? ' ✓' : ''}${errors[l] ? ' !' : ''}`,
        }))}
        onChange={setLang}
      />
      <div role="tabpanel" id={`${id}-lang-panel`} aria-labelledby={`${id}-lang-${lang}`} lang={lang} className="space-y-4">
        {fields.map((f) => {
          const name = `translations.${lang}.${f.name}` as Path<FieldValues>
          const err = errors[lang]?.[f.name]?.message
          const inputId = `${id}-${lang}-${f.name}`
          const required = f.required && lang === current
          return (
            <div key={`${lang}-${f.name}`}>
              <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium">
                {f.label}
                {required && <span aria-hidden> *</span>}
              </label>
              {f.multiline ? (
                <textarea
                  id={inputId}
                  className="field"
                  rows={3}
                  maxLength={f.max}
                  aria-invalid={err ? true : undefined}
                  aria-required={required || undefined}
                  aria-describedby={err ? `${inputId}-err` : undefined}
                  {...register(name)}
                />
              ) : (
                <input
                  id={inputId}
                  className="field"
                  maxLength={f.max}
                  aria-invalid={err ? true : undefined}
                  aria-required={required || undefined}
                  aria-describedby={err ? `${inputId}-err` : undefined}
                  {...register(name)}
                />
              )}
              {err && (
                <p id={`${inputId}-err`} className="mt-1 text-sm text-danger">
                  {err}
                </p>
              )}
            </div>
          )
        })}
      </div>
      <p className="mt-3 text-xs text-ink-2">{autoTranslate ? t('form.autoTranslate', { lang: LANG_NAMES[current] }) : t('form.noAutoTranslate')}</p>
    </fieldset>
  )
}
