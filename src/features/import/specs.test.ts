import { describe, expect, it, vi } from 'vitest'

vi.mock('@/i18n', () => ({ default: { t: (k: string) => k, language: 'en-US' } }))
vi.mock('@/api/resources', () => ({ api: {} }))

const { assetImport, categoryImport, locationImport, userImport } = await import('./specs')
const { applyMapping, autoMap, validateRows } = await import('./core')

function run<T>(spec: { columns: { key: string; header: string }[]; build: (r: Record<string, string>, c: Record<string, string>) => unknown; schema: never }, rows: Record<string, string>[], ctx: Record<string, string> = {}) {
  const headers = Object.keys(rows[0])
  const mapped = applyMapping(rows, autoMap(headers, spec.columns as never))
  return validateRows<T>(mapped, spec.columns as never, (r) => spec.build(r, ctx), spec.schema)
}

describe('import specs', () => {
  it('locations: needs a name in at least one language', () => {
    // A sheet has one header row, so every row carries the same columns.
    const row = (Code: string, id: string, en: string, Latitude: string, Longitude: string) => ({ Code, 'Name (id-ID)': id, 'Name (en-US)': en, Latitude, Longitude })
    const res = run(locationImport() as never, [
      row('WH-1', 'Gudang 1', '', '-6.2', '106.8'),
      row('WH-2', '', '', '', ''),
      row('WH-3', '', 'Far away', '120', '0'),
      row('WH-4', '', 'Precise', '-6.208', '106.845'),
    ] as never)
    expect(res[3].value).toMatchObject({ latitude: -6.208, longitude: 106.845 })
    expect(res[0].errors).toEqual([])
    expect(res[0].value).toMatchObject({ locationCode: 'WH-1', latitude: -6.2, translations: [{ langCode: 'id-ID', locationName: 'Gudang 1' }] })
    expect(res[1].errors[0]).toContain('importer.needName')
    expect(res[2].errors.join()).toMatch(/Latitude/)
  })

  it('categories: resolves parent codes and flags unknown parents', () => {
    const res = run(categoryImport() as never, [
      { Code: 'LAP', Name: 'Laptops', 'Parent code': 'it' },
      { Code: 'PHN', Name: 'Phones', 'Parent code': 'NOPE' },
    ] as never, { IT: 'cat-it' })
    expect(res[0].value).toMatchObject({ categoryCode: 'LAP', parentId: 'cat-it' })
    expect(res[1].errors.join()).toContain('importSpecs.unknownParent')
  })

  it('users: normalises role case and validates email and password', () => {
    const res = run(userImport() as never, [
      { Username: 'sari.w', 'Full name': 'Sari W', Email: 'sari@x.io', 'Initial password': 'longenough', Role: 'staff', Active: 'ya' },
      { Username: 'ab', 'Full name': 'A B', Email: 'nope', 'Initial password': 'short', Role: 'Boss', Active: '' },
    ] as never)
    expect(res[0].value).toMatchObject({ role: 'Staff', isActive: true })
    expect(res[1].errors.length).toBeGreaterThanOrEqual(3)
  })

  it('assets: maps codes to ids, parses dates and prices, rejects unknown codes', () => {
    const ctx = { 'C:LAP': 'cat-lap', 'L:WH-1': 'loc-1' }
    const res = run(assetImport() as never, [
      { 'Asset tag': 'lap-00042', 'Asset name': 'ThinkPad', 'Category code': 'lap', 'Location code': 'WH-1', 'Purchase date': '15/01/2026', 'Purchase price': '18.500.000', Status: 'active' },
      { 'Asset tag': 'X-1', 'Asset name': 'Mystery', 'Category code': 'ZZZ', 'Location code': '', 'Purchase date': '', 'Purchase price': '', Status: '' },
    ] as never, ctx)
    expect(res[0].value).toMatchObject({ assetTag: 'LAP-00042', categoryId: 'cat-lap', locationId: 'loc-1', purchaseDate: '2026-01-15', status: 'Active' })
    expect(res[1].errors.join()).toContain('importSpecs.unknownCategory')
  })
})
