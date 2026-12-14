import type { ExportFormat, ListParams } from '@/api/types'

export type SortOrder = 'asc' | 'desc'

export interface SortState {
  sortBy?: string
  sortOrder?: SortOrder
}

/**
 * Header click cycle: asc -> desc -> server default. The reset returns explicit `undefined` keys
 * so `{ ...prev, ...next }` URL merges actually drop the old sort.
 */
export function nextSort(current: SortState | undefined, field: string): SortState {
  if (current?.sortBy !== field) return { sortBy: field, sortOrder: 'asc' }
  return (current.sortOrder ?? 'asc') === 'asc' ? { sortBy: field, sortOrder: 'desc' } : { sortBy: undefined, sortOrder: undefined }
}

/** Search params every offset list keeps in the URL. */
export interface ListSearch {
  search?: string
  page?: number
  sortBy?: string
  sortOrder?: SortOrder
}

export const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined)

export const pick = <T extends string>(list: readonly T[], v: unknown) => (list.includes(v as T) ? (v as T) : undefined)

/** `'true'`/`'false'` (or booleans) from the URL; anything else is unset. */
export const bool = (v: unknown) => (v === true || v === 'true' ? true : v === false || v === 'false' ? false : undefined)

/** YYYY-MM-DD only. */
export const day = (v: unknown) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined)

/**
 * Parse the shared list params. `sortFields` is the backend whitelist for the resource: the API
 * silently ignores unknown `sortBy` values, so anything else is dropped here.
 */
export function parseList(s: Record<string, unknown>, sortFields: readonly string[]): ListSearch {
  const sortBy = pick(sortFields, s.sortBy)
  return {
    search: str(s.search),
    page: Number(s.page) > 1 ? Math.floor(Number(s.page)) : undefined,
    sortBy,
    sortOrder: sortBy ? pick(['asc', 'desc'] as const, s.sortOrder) : undefined,
  }
}

/** Turn URL list state into API query params. */
export function toQuery(s: ListSearch, pageSize: number): ListParams {
  return {
    search: s.search,
    sortBy: s.sortBy,
    sortOrder: s.sortBy ? (s.sortOrder ?? 'asc') : undefined,
    limit: pageSize,
    offset: ((s.page ?? 1) - 1) * pageSize,
  }
}

/**
 * Inclusive end date for endpoints that compare `<= dateTo 00:00` (scan logs, issues, movements):
 * send the following day so the chosen day is included.
 */
export function inclusiveEnd(d: string | undefined) {
  if (!d) return undefined
  const next = new Date(`${d}T00:00:00Z`)
  next.setUTCDate(next.getUTCDate() + 1)
  return next.toISOString().slice(0, 10)
}

/** Today in local time as YYYY-MM-DD. */
export function today(offsetDays = 0) {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Drop undefined, null and empty-string values (for export filters and query keys). */
export function compact<T extends object>(o: T): Partial<T> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== '')) as Partial<T>
}

/** YYYY-MM-DD -> RFC3339 midnight UTC (export filters bound to Go time.Time). */
export const rfc3339 = (d: string | undefined) => (d ? `${d}T00:00:00Z` : undefined)

/**
 * Export request body from the current list state. Export filters override URL filters on the
 * backend, so everything the list shows goes in `filters`.
 */
export function exportBody(format: ExportFormat, s: ListSearch, filters: object) {
  const f = compact(filters)
  return {
    format,
    searchQuery: s.search,
    filters: Object.keys(f).length ? f : undefined,
    sort: s.sortBy ? { field: s.sortBy, order: s.sortOrder ?? 'asc' } : undefined,
  }
}

/** Split `items` into chunks of at most `size`. */
export function chunk<T>(items: readonly T[], size: number): T[][] {
  const out: T[][] = []
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size))
  return out
}
