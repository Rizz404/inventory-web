import { LANGS, type LangCode } from '@/api/types'

/** Form state for multilingual fields: one record of field values per language. */
export type TranslationValues<F extends string> = Record<LangCode, Record<F, string>>

export function emptyTranslations<F extends string>(fields: readonly F[]): TranslationValues<F> {
  const blank = Object.fromEntries(fields.map((f) => [f, ''])) as Record<F, string>
  return Object.fromEntries(LANGS.map((l) => [l, { ...blank }])) as TranslationValues<F>
}

/** Seed form state from an entity's `translations[]` (any missing language stays blank). */
export function fromTranslations<F extends string>(
  fields: readonly F[],
  rows: readonly ({ langCode: string } & Partial<Record<F, string | null>>)[] | null | undefined,
): TranslationValues<F> {
  const out = emptyTranslations(fields)
  for (const row of rows ?? []) {
    const lang = LANGS.find((l) => l === row.langCode)
    if (!lang) continue
    for (const f of fields) out[lang][f] = row[f] ?? ''
  }
  return out
}

/**
 * Payload rows for languages that have their required field filled. The backend auto-translates
 * missing languages a few seconds after save, so blank languages are simply left out.
 */
export function toTranslations<F extends string>(values: TranslationValues<F>, required: F): ({ langCode: LangCode } & Partial<Record<F, string>>)[] {
  return LANGS.flatMap((lang) => {
    const v = values[lang]
    if (!v[required]?.trim()) return []
    const row: Record<string, string> = { langCode: lang }
    for (const [k, val] of Object.entries(v) as [F, string][]) {
      const trimmed = val.trim()
      if (trimmed) row[k] = trimmed
    }
    return [row as { langCode: LangCode } & Partial<Record<F, string>>]
  })
}

/**
 * Update rows: every language that has any value is upserted by `langCode`. Optional fields
 * that were cleared are sent as empty strings so the backend can blank them.
 */
export function toTranslationUpdates<F extends string>(values: TranslationValues<F>, initial: TranslationValues<F>) {
  return LANGS.flatMap((lang) => {
    const v = values[lang]
    const changed = (Object.keys(v) as F[]).some((k) => v[k].trim() !== initial[lang][k].trim())
    const any = (Object.values(v) as string[]).some((x) => x.trim())
    if (!changed || !any) return []
    const row: Record<string, string> = { langCode: lang }
    for (const [k, val] of Object.entries(v) as [F, string][]) row[k] = val.trim()
    return [row as { langCode: LangCode } & Record<F, string>]
  })
}
