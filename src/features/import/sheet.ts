import type { ImportColumn, Row } from './core'

// SheetJS is loaded only when a file is read or a template is written.
const xlsx = () => import('xlsx')

/** Read the first sheet of a CSV/XLSX/XLS/ODS file into header names and string rows. */
export async function readSheet(file: File): Promise<{ headers: string[]; rows: Row[] }> {
  const XLSX = await xlsx()
  const wb = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: false, dense: true })
  const ws = wb.Sheets[wb.SheetNames[0]]
  if (!ws) return { headers: [], rows: [] }
  // raw:false gives the displayed text, so codes like 00012 keep their leading zeros.
  // dateNF makes native date cells come out as unambiguous YYYY-MM-DD text.
  const matrix = XLSX.utils.sheet_to_json<string[]>(ws, { header: 1, raw: false, defval: '', blankrows: false, dateNF: 'yyyy-mm-dd' })
  const [head = [], ...body] = matrix
  const headers = head.map((h, i) => String(h).trim() || `Column ${i + 1}`)
  const rows = body.map((cells) => Object.fromEntries(headers.map((h, i) => [h, String(cells[i] ?? '')])))
  return { headers, rows }
}

/** Download an XLSX template: header row, one example row, and a notes sheet. */
export async function downloadTemplate(name: string, columns: ImportColumn[], notes: string[]) {
  const XLSX = await xlsx()
  const wb = XLSX.utils.book_new()
  const ws = XLSX.utils.aoa_to_sheet([columns.map((c) => (c.required ? `${c.header} *` : c.header)), columns.map((c) => c.example ?? '')])
  ws['!cols'] = columns.map((c) => ({ wch: Math.max(12, c.header.length + 4) }))
  XLSX.utils.book_append_sheet(wb, ws, 'Import')
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(notes.map((n) => [n])), 'Notes')
  XLSX.writeFile(wb, `${name}_import_template.xlsx`)
}
