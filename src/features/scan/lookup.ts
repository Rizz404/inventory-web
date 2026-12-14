import { ApiError } from '@/api/client'
import { api } from '@/api/resources'
import type { Asset, ScanMethod, ScanResult } from '@/api/types'

/** Tags are at most 50 characters (CreateAssetPayload `max=50`) with no whitespace. */
export function normaliseTag(raw: string) {
  return raw.trim().toUpperCase()
}

export function isPlausibleTag(tag: string) {
  return tag.length > 0 && tag.length <= 50 && /^[\x21-\x7E]+$/.test(tag)
}

export type Lookup = { result: 'Success'; tag: string; asset: Asset } | { result: Exclude<ScanResult, 'Success'>; tag: string; asset?: undefined }

/** Look a scanned or typed value up; the outcome maps 1:1 onto the backend's scan result values. */
export async function lookUpTag(raw: string): Promise<Lookup> {
  const tag = normaliseTag(raw)
  if (!isPlausibleTag(tag)) return { result: 'Invalid ID', tag: raw.trim().slice(0, 100) }
  try {
    const res = await api.assets.byTag(tag)
    return { result: 'Success', tag, asset: res.data }
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return { result: 'Asset Not Found', tag }
    throw e
  }
}

export interface ScanEntry {
  scannedValue: string
  scanMethod: ScanMethod
  scanResult: ScanResult
  assetId: string | null
  scanLocationLat?: number
  scanLocationLng?: number
}

export function toScanEntry(l: Lookup, method: ScanMethod, coords?: { lat: number; lng: number }): ScanEntry {
  return {
    scannedValue: l.tag || '(empty)',
    scanMethod: method,
    scanResult: l.result,
    assetId: l.asset?.id ?? null,
    scanLocationLat: coords?.lat,
    scanLocationLng: coords?.lng,
  }
}
