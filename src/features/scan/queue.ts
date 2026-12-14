import type { ScanEntry } from './lookup'

const KEY = 'inv.scanQueue'
export const BATCH = 100

export interface QueuedScan extends ScanEntry {
  /** Client id so a retry never double-counts the same scan in the session list. */
  key: string
  at: string
}

/**
 * Pending scan logs survive reloads in localStorage, so a weak connection loses nothing (SCAN-4).
 * `flush` sends them in batches of 100 via `/scan-logs/bulk` and keeps whatever failed.
 */
export function loadQueue(storage: Pick<Storage, 'getItem'> = localStorage): QueuedScan[] {
  try {
    const raw = JSON.parse(storage.getItem(KEY) ?? '[]')
    return Array.isArray(raw) ? raw : []
  } catch {
    return []
  }
}

export function saveQueue(items: QueuedScan[], storage: Pick<Storage, 'setItem'> = localStorage) {
  storage.setItem(KEY, JSON.stringify(items))
}

export async function flushQueue(items: QueuedScan[], send: (batch: ScanEntry[]) => Promise<unknown>) {
  const remaining = [...items]
  let sent = 0
  let error: unknown = null
  while (remaining.length) {
    const batch = remaining.slice(0, BATCH)
    try {
      // Strip client-only fields; the backend sets the timestamp itself.
      await send(batch.map(({ key: _k, at: _a, ...entry }) => entry))
    } catch (e) {
      // Stop at the first failure and keep this batch and everything after it for the next try.
      error = e
      break
    }
    remaining.splice(0, batch.length)
    sent += batch.length
  }
  return { sent, remaining, error }
}

/** Session tally: unique tags seen, how many matched an asset, how many did not. */
export function tally(items: Pick<QueuedScan, 'scannedValue' | 'scanResult'>[]) {
  const latest = new Map<string, string>()
  for (const i of items) latest.set(i.scannedValue, i.scanResult)
  let found = 0
  let missing = 0
  for (const r of latest.values()) {
    if (r === 'Success') found++
    else missing++
  }
  return { unique: latest.size, found, missing }
}
