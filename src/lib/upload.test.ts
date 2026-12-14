import { describe, expect, it } from 'vitest'
import { batchBySize, checkImage, MB } from './upload'

const file = (name: string, size: number, type = 'image/png') => new File([new Uint8Array(size)], name, { type })

describe('checkImage', () => {
  it('accepts images under the limit', () => {
    expect(checkImage(file('a.png', 1000), 5 * MB)).toBeNull()
  })
  it('rejects wrong types, empty files and oversize files', () => {
    expect(checkImage(file('a.pdf', 10, 'application/pdf'), MB)).toEqual({ kind: 'type' })
    expect(checkImage(file('a.png', 0), MB)).toEqual({ kind: 'empty' })
    expect(checkImage(file('a.jpg', 2 * MB, 'image/jpeg'), MB)).toEqual({ kind: 'size', max: MB })
  })
})

describe('batchBySize', () => {
  it('keeps each batch under the request limit', () => {
    const sizes = [4, 4, 4, 3, 9, 1].map((n) => n * MB)
    const batches = batchBySize(sizes, (s) => s, 10 * MB)
    expect(batches).toEqual([[4 * MB, 4 * MB], [4 * MB, 3 * MB], [9 * MB, 1 * MB]])
  })
  it('caps the number of items per batch', () => {
    expect(batchBySize([1, 1, 1, 1, 1], () => 1, 100, 2)).toEqual([[1, 1], [1, 1], [1]])
  })
})
