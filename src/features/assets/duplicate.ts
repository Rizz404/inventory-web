import type { Asset, AssetPayload } from '@/api/types'

/** Payload for one copy of `source` with a new tag (serial numbers are unique, so they are not copied). */
export function copyPayload(source: Asset, tag: string, dataMatrixImageUrl?: string): AssetPayload & { dataMatrixImageUrl?: string } {
  return {
    assetTag: tag,
    assetName: source.assetName,
    categoryId: source.categoryId,
    brand: source.brand ?? undefined,
    model: source.model ?? undefined,
    purchaseDate: source.purchaseDate?.slice(0, 10),
    purchasePrice: source.purchasePrice ?? undefined,
    vendorName: source.vendorName ?? undefined,
    warrantyEnd: source.warrantyEnd?.slice(0, 10),
    status: source.status,
    condition: source.condition,
    locationId: source.locationId ?? undefined,
    dataMatrixImageUrl: dataMatrixImageUrl || undefined,
  }
}

/** Pair generated tags with the URLs returned by `upload/bulk-datamatrix` (index-aligned, "" = failed). */
export function pairUploads(tags: string[], urls: string[]) {
  const ok: { tag: string; url: string }[] = []
  const failed: string[] = []
  tags.forEach((tag, i) => (urls[i] ? ok.push({ tag, url: urls[i] }) : failed.push(tag)))
  return { ok, failed }
}

/**
 * Tags from `generate-bulk-tags` can collide with tags in other categories (gap B17). Given the
 * taken set, keep free tags and extend the sequence past the taken ones until `quantity` is reached.
 */
export function freeTags(code: string, start: number, quantity: number, taken: ReadonlySet<string>) {
  const out: string[] = []
  for (let n = start; out.length < quantity && n < start + quantity + 500; n++) {
    const tag = `${code}-${String(n).padStart(5, '0')}`
    if (!taken.has(tag)) out.push(tag)
  }
  return out
}
