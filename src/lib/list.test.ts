import { describe, expect, it } from 'vitest'
import { bool, chunk, compact, day, exportBody, inclusiveEnd, nextSort, parseList, toQuery } from './list'

describe('parseList', () => {
  it('keeps only whitelisted sort fields', () => {
    expect(parseList({ sortBy: 'assetTag', sortOrder: 'desc' }, ['assetTag'])).toMatchObject({ sortBy: 'assetTag', sortOrder: 'desc' })
    expect(parseList({ sortBy: 'password', sortOrder: 'desc' }, ['assetTag'])).toMatchObject({ sortBy: undefined, sortOrder: undefined })
  })

  it('normalises page and search', () => {
    expect(parseList({ page: '3', search: '  lap ' }, [])).toMatchObject({ page: 3, search: 'lap' })
    expect(parseList({ page: '0', search: '' }, [])).toMatchObject({ page: undefined, search: undefined })
  })
})

describe('toQuery', () => {
  it('turns pages into offsets and defaults sort order', () => {
    expect(toQuery({ page: 2, sortBy: 'name' }, 20)).toEqual({ search: undefined, sortBy: 'name', sortOrder: 'asc', limit: 20, offset: 20 })
    expect(toQuery({}, 20)).toMatchObject({ sortOrder: undefined, offset: 0 })
  })
})

describe('helpers', () => {
  it('parses booleans and days strictly', () => {
    expect(bool('true')).toBe(true)
    expect(bool('false')).toBe(false)
    expect(bool('yes')).toBeUndefined()
    expect(day('2026-12-14')).toBe('2026-12-14')
    expect(day('14/12/2026')).toBeUndefined()
  })

  it('makes end dates inclusive across month boundaries', () => {
    expect(inclusiveEnd('2026-12-31')).toBe('2027-01-01')
    expect(inclusiveEnd('2024-02-28')).toBe('2024-02-29')
    expect(inclusiveEnd(undefined)).toBeUndefined()
  })

  it('builds export bodies from list state', () => {
    expect(exportBody('pdf', { search: 'lap', sortBy: 'assetTag', sortOrder: 'desc' }, { status: 'Active', brand: undefined })).toEqual({
      format: 'pdf',
      searchQuery: 'lap',
      filters: { status: 'Active' },
      sort: { field: 'assetTag', order: 'desc' },
    })
    expect(exportBody('excel', {}, {})).toEqual({ format: 'excel', searchQuery: undefined, filters: undefined, sort: undefined })
  })

  it('compacts and chunks', () => {
    expect(compact({ a: 1, b: '', c: undefined, d: null, e: false })).toEqual({ a: 1, e: false })
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]])
  })
})

describe('nextSort', () => {
  it('cycles asc -> desc -> default and clears the keys when merged', () => {
    const asc = nextSort({}, 'name')
    expect(asc).toEqual({ sortBy: 'name', sortOrder: 'asc' })
    const desc = nextSort(asc, 'name')
    expect(desc).toEqual({ sortBy: 'name', sortOrder: 'desc' })
    const reset = nextSort(desc, 'name')
    expect({ ...desc, page: 2, ...reset }).toMatchObject({ sortBy: undefined, sortOrder: undefined })
    expect(nextSort(desc, 'email')).toEqual({ sortBy: 'email', sortOrder: 'asc' })
  })
})
