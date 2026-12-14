import type { z } from 'zod'

export interface ImportColumn {
  /** Payload field (dot path for translations, e.g. `name.en-US`). */
  key: string
  /** Header written in the template and matched case-insensitively on import. */
  header: string
  required?: boolean
  /** Short example for the template's second row. */
  example?: string
  /** Extra header spellings accepted when auto-mapping. */
  aliases?: string[]
}

export type Row = Record<string, string>

export interface RowResult<T> {
  index: number
  /** 1-based row number as shown in the spreadsheet (header is row 1). */
  line: number
  value?: T
  errors: string[]
}

const norm = (s: string) => s.toLowerCase().replace(/[\s_\-()*]/g, '')

/** Map spreadsheet headers onto columns: exact header, key, or alias match (case/space-insensitive). */
export function autoMap(headers: string[], columns: ImportColumn[]): Record<string, string | undefined> {
  const out: Record<string, string | undefined> = {}
  for (const c of columns) {
    const names = [c.header, c.key, ...(c.aliases ?? [])].map(norm)
    out[c.key] = headers.find((h) => names.includes(norm(h)))
  }
  return out
}

/** Re-key raw rows by column key using the mapping; cells are trimmed strings, blank rows dropped. */
export function applyMapping(rows: Row[], mapping: Record<string, string | undefined>): Row[] {
  return rows
    .map((r) => Object.fromEntries(Object.entries(mapping).map(([key, header]) => [key, header ? String(r[header] ?? '').trim() : ''])))
    .filter((r) => Object.values(r).some((v) => v !== ''))
}

/**
 * Validate mapped rows. `build` turns a row into a payload candidate; `schema` validates it.
 * Messages are prefixed with the column header so people can find the cell.
 */
export function validateRows<T>(rows: Row[], columns: ImportColumn[], build: (row: Row) => unknown, schema: z.ZodType<T>): RowResult<T>[] {
  const headerOf = (path: PropertyKey[]) => {
    const key = path.map(String).join('.')
    return columns.find((c) => c.key === key || key.startsWith(`${c.key}.`) || c.key.startsWith(`${path[0] as string}.`))?.header ?? key
  }
  return rows.map((row, index) => {
    const missing = columns.filter((c) => c.required && !row[c.key]).map((c) => `${c.header}: required`)
    if (missing.length) return { index, line: index + 2, errors: missing }
    const parsed = schema.safeParse(build(row))
    if (parsed.success) return { index, line: index + 2, value: parsed.data, errors: [] }
    return { index, line: index + 2, errors: parsed.error.issues.map((i) => `${headerOf(i.path)}: ${i.message}`) }
  })
}

/** Duplicate values of `key` within the file (e.g. codes or tags), reported per row. */
export function duplicates(rows: Row[], key: string): Map<number, string> {
  const seen = new Map<string, number>()
  const out = new Map<number, string>()
  rows.forEach((r, i) => {
    const v = r[key]?.toUpperCase()
    if (!v) return
    if (seen.has(v)) out.set(i, `duplicate of row ${seen.get(v)! + 2}`)
    else seen.set(v, i)
  })
  return out
}

/** Text cell -> boolean; accepts true/false, yes/no, 1/0, ya/tidak. */
export function parseBool(v: string): boolean | undefined {
  const s = v.trim().toLowerCase()
  if (['true', 'yes', 'y', '1', 'ya'].includes(s)) return true
  if (['false', 'no', 'n', '0', 'tidak'].includes(s)) return false
  return undefined
}

/** Spreadsheet dates arrive as YYYY-MM-DD text, d/m/y text, or Excel serial numbers. */
export function parseDay(v: string): string | undefined {
  const s = v.trim()
  if (!s) return undefined
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10)
  if (/^\d{5}(\.\d+)?$/.test(s)) {
    const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(Number(s)) * 86_400_000)
    return d.toISOString().slice(0, 10)
  }
  const m = /^(\d{1,2})[/.](\d{1,2})[/.](\d{4})$/.exec(s)
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`
  return s
}

/** True for a real calendar date in YYYY-MM-DD (rejects 2026-13-45, 2026-02-30). */
export function isRealDay(v: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false
  const d = new Date(`${v}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v
}

/**
 * Spreadsheet amounts: `18500000`, `18,500,000.50` (en) or `18.500.000,50` (id/ja style).
 * With both marks present the last one is the decimal mark. With one kind repeated it is grouping.
 * A single mark is grouping only when exactly three digits follow (`250.000`), otherwise decimal.
 */
export function num(v: string): number | undefined {
  const s = v.trim().replace(/[^\d.,-]/g, '')
  if (!s || s === '-') return undefined
  const dots = (s.match(/\./g) ?? []).length
  const commas = (s.match(/,/g) ?? []).length
  let decimal: '.' | ',' | null = null
  if (dots && commas) decimal = s.lastIndexOf('.') > s.lastIndexOf(',') ? '.' : ','
  else if (dots === 1 || commas === 1) decimal = /[.,]\d{3}$/.test(s) ? null : dots ? '.' : ','
  const group = decimal === '.' ? /,/g : decimal === ',' ? /\./g : /[.,]/g
  return Number(s.replace(group, '').replace(',', '.'))
}

/** Coordinates and other plain decimals: a comma or point is always the decimal mark. */
export const decimal = (v: string) => (v.trim() === '' ? undefined : Number(v.trim().replace(',', '.')))

export const opt = (v: string) => (v.trim() === '' ? undefined : v.trim())

/** Thrown by a row-by-row `send` after `done` rows were already created. */
export class PartialImportError extends Error {
  readonly done: number
  readonly cause: unknown
  constructor(done: number, cause: unknown) {
    super(cause instanceof Error ? cause.message : String(cause))
    this.done = done
    this.cause = cause
  }
}
