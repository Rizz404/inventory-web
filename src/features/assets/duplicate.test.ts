import { describe, expect, it } from 'vitest'
import type { Asset } from '@/api/types'
import { copyPayload, freeTags, pairUploads } from './duplicate'

const source = {
  id: 'a1',
  assetTag: 'LAP-00001',
  assetName: 'ThinkPad',
  categoryId: 'c1',
  brand: 'Lenovo',
  model: null,
  serialNumber: 'SN-1',
  purchaseDate: '2026-01-02T00:00:00Z',
  purchasePrice: 1200,
  vendorName: null,
  warrantyEnd: null,
  status: 'Active',
  condition: 'Good',
  locationId: 'l1',
  assignedToId: 'u1',
} as unknown as Asset

describe('duplicate asset helpers', () => {
  it('copies shared fields but never serial number or holder', () => {
    const p = copyPayload(source, 'LAP-00002', 'https://x/LAP-00002.png')
    expect(p).toMatchObject({ assetTag: 'LAP-00002', assetName: 'ThinkPad', brand: 'Lenovo', purchaseDate: '2026-01-02', locationId: 'l1' })
    expect(p).not.toHaveProperty('serialNumber')
    expect(p).not.toHaveProperty('assignedTo')
    expect(p.model).toBeUndefined()
  })

  it('pairs upload URLs with tags and reports failures', () => {
    expect(pairUploads(['A', 'B', 'C'], ['u1', '', 'u3'])).toEqual({
      ok: [
        { tag: 'A', url: 'u1' },
        { tag: 'C', url: 'u3' },
      ],
      failed: ['B'],
    })
  })

  it('skips taken tags and keeps the requested quantity', () => {
    expect(freeTags('LAP', 2, 3, new Set(['LAP-00003']))).toEqual(['LAP-00002', 'LAP-00004', 'LAP-00005'])
  })
})
