import { z } from 'zod'
import { LANGS, type LangCode } from '@/api/types'

/** Movement notes: optional in every language; the backend does not auto-translate them. */
export const notesSchema = z.object(
  Object.fromEntries(LANGS.map((l) => [l, z.object({ notes: z.string().max(2000) })])) as Record<LangCode, z.ZodObject<{ notes: z.ZodString }>>,
)
