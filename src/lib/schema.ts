import { z } from 'zod'
import { LANGS, type LangCode } from '@/api/types'
import i18n from '@/i18n'

/** Blank string -> undefined (optional inputs send nothing instead of ""). */
export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => v || undefined)

/** Positive number from an `<input type="number">` that may be blank. */
export const optionalPositive = z
  .union([z.literal(''), z.coerce.number().positive()])
  .optional()
  .transform((v) => (v === '' || v === undefined ? undefined : v))

/** YYYY-MM-DD from `<input type="date">`, blank -> undefined. */
export const optionalDate = z
  .union([z.literal(''), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)])
  .optional()
  .transform((v) => v || undefined)

export const requiredDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)

/**
 * Translation group schema: `required` must be filled in the current UI language (FND-5);
 * every field respects its `max`. Messages come from i18n at validation time.
 */
export function translationsSchema<S extends Record<string, { max?: number }>>(spec: S, required: keyof S & string) {
  type F = keyof S & string
  const fields = Object.keys(spec) as F[]
  const lang = z.object(Object.fromEntries(fields.map((f) => [f, z.string().max(spec[f].max ?? 10_000, { error: () => i18n.t('validation.max', { count: spec[f].max ?? 0 }) })])) as Record<F, z.ZodString>)
  return z
    .object(Object.fromEntries(LANGS.map((l) => [l, lang])) as Record<LangCode, typeof lang>)
    .superRefine((v, ctx) => {
      const current = (LANGS.find((l) => l === i18n.language) ?? 'en-US') as LangCode
      const values = v as Record<LangCode, Record<F, string>>
      if (!values[current][required].trim()) {
        ctx.addIssue({ code: 'custom', path: [current, required], message: i18n.t('validation.required') })
      }
      // An optional field without its required sibling would be dropped silently; flag it instead.
      for (const l of LANGS) {
        const row = values[l]
        if (!row[required].trim() && fields.some((f) => f !== required && row[f].trim())) {
          ctx.addIssue({ code: 'custom', path: [l, required], message: i18n.t('validation.required') })
        }
      }
    })
}
