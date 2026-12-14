import { describe, expect, it } from 'vitest'
import { isPlausibleTag, normaliseTag, toScanEntry } from './lookup'

describe('scan lookup helpers', () => {
  it('normalises and validates tags', () => {
    expect(normaliseTag('  lap-00001 ')).toBe('LAP-00001')
    expect(isPlausibleTag('LAP-00001')).toBe(true)
    expect(isPlausibleTag('')).toBe(false)
    expect(isPlausibleTag('HAS SPACE')).toBe(false)
    expect(isPlausibleTag('X'.repeat(51))).toBe(false)
  })

  it('builds scan log entries with optional coordinates', () => {
    expect(toScanEntry({ result: 'Asset Not Found', tag: 'NOPE-1' }, 'MANUAL_INPUT')).toEqual({
      scannedValue: 'NOPE-1',
      scanMethod: 'MANUAL_INPUT',
      scanResult: 'Asset Not Found',
      assetId: null,
      scanLocationLat: undefined,
      scanLocationLng: undefined,
    })
    expect(toScanEntry({ result: 'Invalid ID', tag: '' }, 'DATA_MATRIX', { lat: -6.2, lng: 106.8 })).toMatchObject({
      scannedValue: '(empty)',
      scanLocationLat: -6.2,
    })
  })
})
