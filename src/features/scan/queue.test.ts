import { describe, expect, it, vi } from 'vitest'
import { flushQueue, loadQueue, saveQueue, tally, type QueuedScan } from './queue'

const scan = (n: number, result: QueuedScan['scanResult'] = 'Success'): QueuedScan => ({
  key: `k${n}`,
  at: '2026-12-14T00:00:00Z',
  scannedValue: `TAG-${n}`,
  scanMethod: 'DATA_MATRIX',
  scanResult: result,
  assetId: result === 'Success' ? `a${n}` : null,
})

describe('scan queue', () => {
  it('round-trips through storage and survives garbage', () => {
    const store = new Map<string, string>()
    const s = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) }
    saveQueue([scan(1)], s)
    expect(loadQueue(s)).toHaveLength(1)
    store.set('inv.scanQueue', '{not json')
    expect(loadQueue(s)).toEqual([])
  })

  it('sends batches of 100 without client-only fields', async () => {
    const send = vi.fn(async () => {})
    const { sent, remaining } = await flushQueue(Array.from({ length: 205 }, (_, i) => scan(i)), send)
    expect(sent).toBe(205)
    expect(remaining).toEqual([])
    expect(send).toHaveBeenCalledTimes(3)
    expect((send.mock.calls[0] as unknown as [object[]])[0][0]).not.toHaveProperty('key')
  })

  it('keeps what failed', async () => {
    let calls = 0
    const send = vi.fn(async () => {
      if (++calls === 2) throw new Error('offline')
    })
    const r = await flushQueue(Array.from({ length: 150 }, (_, i) => scan(i)), send)
    expect(r.sent).toBe(100)
    expect(r.remaining).toHaveLength(50)
    expect(r.remaining[0].key).toBe('k100')
    expect((r.error as Error).message).toBe('offline')
  })

  it('tallies unique tags by their latest result', () => {
    expect(tally([scan(1), scan(1), scan(2, 'Asset Not Found'), scan(3)])).toEqual({ unique: 3, found: 2, missing: 1 })
  })
})

describe('offline scans', () => {
  it('count once resolved and are sent without the client flag', async () => {
    const pending = { ...scan(9, 'Asset Not Found'), pending: true }
    expect(tally([pending, scan(1)])).toEqual({ unique: 2, found: 1, missing: 0 })
    const send = vi.fn(async () => {})
    await flushQueue([{ ...pending, pending: false }], send)
    expect((send.mock.calls[0] as unknown as [object[]])[0][0]).not.toHaveProperty('pending')
  })
})
