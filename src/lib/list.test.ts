import { describe, expect, it } from 'vitest'
import { bool, chunk, compact, day, parseList, toQuery } from './list'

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

  it('compacts and chunks', () => {
    expect(compact({ a: 1, b: '', c: undefined, d: null, e: false })).toEqual({ a: 1, e: false })
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]])
  })
})
