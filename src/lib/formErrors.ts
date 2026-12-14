import type { FieldError, FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { ApiError } from '@/api/client'

/** Go struct field (as returned in `error[].field`, backend gap B12) -> camelCase JSON key. */
export function goFieldToKey(field: string) {
  // Trailing initialisms: CategoryID -> categoryId, DataMatrixImageURL -> dataMatrixImageUrl.
  const normalised = field.replace(/(ID|URL|IDs|FCM)$/, (m) => m.charAt(0) + m.slice(1).toLowerCase())
  // Leading initialisms: FCMToken -> fcmToken.
  const lead = /^[A-Z]+(?=[A-Z][a-z])/.exec(normalised)?.[0]
  return lead && lead.length > 1
    ? lead.toLowerCase() + normalised.slice(lead.length)
    : normalised.charAt(0).toLowerCase() + normalised.slice(1)
}

/**
 * Put server validation errors onto the matching inputs. `map` overrides the default conversion
 * for fields whose form name differs (e.g. `{ AssignedTo: 'assignedTo' }`). Returns the messages that
 * matched no field, so the caller can show them in a form-level alert.
 */
export function applyServerErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly string[],
  map: Record<string, string> = {},
): string[] {
  if (!(error instanceof ApiError) || error.fields.length === 0) return []
  const unmatched: string[] = []
  for (const f of error.fields) {
    // Nested fields arrive as e.g. "Translations[0].Title"; the last segment names the input.
    const leaf = f.field.split('.').pop() ?? f.field
    const key = map[f.field] ?? map[leaf] ?? goFieldToKey(leaf.replace(/\[\d+\]$/, ''))
    if (fields.includes(key)) setError(key as Path<T>, { type: 'server', message: f.message })
    else unmatched.push(f.message)
  }
  return unmatched
}

/**
 * Message for an input: server and manual errors carry already-localised text; zod's own messages
 * are English defaults, so client validation shows the i18n fallback instead.
 */
export function fieldError(err: FieldError | undefined, fallback: string) {
  if (!err) return undefined
  return (err.type === 'server' || err.type === 'manual') && err.message ? err.message : fallback
}
