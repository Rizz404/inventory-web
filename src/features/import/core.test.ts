import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { applyMapping, autoMap, decimal, duplicates, isRealDay, num, parseBool, parseDay, validateRows, type ImportColumn } from './core'

const columns: ImportColumn[] = [
  { key: 'code', header: 'Code', required: true, aliases: ['kode'] },
  { key: 'name.en-US', header: 'Name (English)', required: true },
  { key: 'floor', header: 'Floor' },
]

describe('import core', () => {
  it('auto-maps headers by name, key or alias, ignoring case and spacing', () => {
    expect(autoMap(['KODE', 'name (english)', 'Other'], columns)).toEqual({ code: 'KODE', 'name.en-US': 'name (english)', floor: undefined })
  })

  it('re-keys rows, trims cells and drops blank rows', () => {
    const rows = applyMapping([{ KODE: ' A1 ', N: 'Lobby' }, { KODE: '', N: '' }], { code: 'KODE', 'name.en-US': 'N', floor: undefined })
    expect(rows).toEqual([{ code: 'A1', 'name.en-US': 'Lobby', floor: '' }])
  })

  it('validates rows and reports spreadsheet line numbers', () => {
    const schema = z.object({ code: z.string().max(3), name: z.string() })
    const res = validateRows(
      [
        { code: 'A1', 'name.en-US': 'Lobby', floor: '' },
        { code: '', 'name.en-US': 'X', floor: '' },
        { code: 'TOOLONG', 'name.en-US': 'Y', floor: '' },
      ],
      columns,
      (r) => ({ code: r.code, name: r['name.en-US'] }),
      schema,
    )
    expect(res[0]).toMatchObject({ line: 2, errors: [], value: { code: 'A1', name: 'Lobby' } })
    expect(res[1]).toMatchObject({ line: 3, errors: ['Code: required'] })
    expect(res[2].errors[0]).toMatch(/^Code: /)
  })

  it('finds duplicates inside the file', () => {
    expect(duplicates([{ code: 'a' }, { code: 'B' }, { code: 'A' }], 'code')).toEqual(new Map([[2, 'duplicate of row 2']]))
  })

  it('parses booleans and spreadsheet dates', () => {
    expect(parseBool('Ya')).toBe(true)
    expect(parseBool('no')).toBe(false)
    expect(parseBool('maybe')).toBeUndefined()
    expect(parseDay('2026-12-14T00:00:00')).toBe('2026-12-14')
    expect(parseDay('14/12/2026')).toBe('2026-12-14')
    expect(parseDay('46370')).toBe('2026-12-14')
  })
})

describe('num', () => {
  it('reads plain, en and id/ja formatted numbers', () => {
    expect(num('18500000')).toBe(18500000)
    expect(num('18,500,000.50')).toBe(18500000.5)
    expect(num('18.500.000')).toBe(18500000)
    expect(num('18.500.000,5')).toBe(18500000.5)
    expect(num('Rp 250.000')).toBe(250000)
    expect(num('-6.2088')).toBe(-6.2088)
    expect(num('')).toBeUndefined()
  })
})

describe('coordinates and calendar dates', () => {
  it('keeps three-decimal coordinates intact', () => {
    expect(decimal('-6.208')).toBe(-6.208)
    expect(decimal('106,845')).toBe(106.845)
    expect(decimal('')).toBeUndefined()
  })
  it('accepts only real calendar days', () => {
    expect(isRealDay('2026-12-14')).toBe(true)
    expect(isRealDay('2026-13-45')).toBe(false)
    expect(isRealDay('2026-02-30')).toBe(false)
    expect(isRealDay('14/12/2026')).toBe(false)
  })
})
