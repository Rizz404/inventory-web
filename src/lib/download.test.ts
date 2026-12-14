import { describe, expect, it } from 'vitest'
import { ApiError } from '@/api/client'
import { fallbackName, filenameFrom, saveExport } from './download'

describe('filenameFrom', () => {
  it('reads unquoted, quoted and RFC 5987 names', () => {
    expect(filenameFrom('attachment; filename=asset_list_2026-12-14_10-00-00.pdf')).toBe('asset_list_2026-12-14_10-00-00.pdf')
    expect(filenameFrom('attachment; filename="users.xlsx"')).toBe('users.xlsx')
    expect(filenameFrom("attachment; filename*=UTF-8''%E8%B3%87%E7%94%A3.pdf")).toBe('資産.pdf')
    expect(filenameFrom("attachment; filename*=UTF-8''100%.pdf")).toBe('100%.pdf')
    expect(filenameFrom(null)).toBeNull()
  })
})

describe('fallbackName', () => {
  it('builds prefix_timestamp.ext', () => {
    expect(fallbackName('scan_logs', 'xlsx', new Date(2026, 11, 14, 9, 5, 7))).toBe('scan_logs_2026-12-14_09-05-07.xlsx')
  })
})

describe('saveExport', () => {
  it('throws the API error when a JSON envelope comes back instead of a file', async () => {
    const res = new Response(JSON.stringify({ status: 'error', message: 'Validation failed' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    })
    const err = await saveExport(res, 'users', 'pdf').catch((e) => e)
    expect(err).toBeInstanceOf(ApiError)
    expect(err.message).toBe('Validation failed')
  })
})
