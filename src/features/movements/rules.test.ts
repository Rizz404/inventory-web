import { describe, expect, it } from 'vitest'
import { movementProblems } from './rules'

const a = { assetTag: 'A-1', locationId: 'L1', assignedToId: 'U1' }
const b = { assetTag: 'B-2', locationId: 'L2', assignedToId: null }

describe('movementProblems', () => {
  it('flags moves to the current location or holder', () => {
    expect(movementProblems([a, b], { toLocationId: 'L1' })).toEqual([a])
    expect(movementProblems([a, b], { toUserId: 'U1' })).toEqual([a])
  })

  it('accepts real changes and ignores an empty destination', () => {
    expect(movementProblems([a, b], { toLocationId: 'L3', toUserId: 'U2' })).toEqual([])
    expect(movementProblems([a], {})).toEqual([])
  })
})
