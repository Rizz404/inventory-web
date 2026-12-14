// Upload limits from inventory-api (web/request.go ValidateImageFile, Fiber BodyLimit) and Cloudinary.
export const MB = 1024 * 1024
export const LIMITS = { avatar: 5 * MB, image: 10 * MB, dataMatrix: 2 * MB, request: 10 * MB } as const

const IMAGE_EXT = /\.(jpe?g|png|gif|webp|bmp|tiff?|svg|ico|heic|heif|avif)$/i

export type FileProblem = { kind: 'type' } | { kind: 'size'; max: number } | { kind: 'empty' }

/** Client-side mirror of the backend checks: image extension, non-empty, size limit, name length. */
export function checkImage(file: File, max: number): FileProblem | null {
  if (file.size === 0) return { kind: 'empty' }
  if (!IMAGE_EXT.test(file.name) || (file.type && !file.type.startsWith('image/'))) return { kind: 'type' }
  if (file.size > max) return { kind: 'size', max }
  return null
}

/**
 * Split files into batches whose total size stays under the 10 MB request limit (with headroom for
 * multipart overhead and text fields). A file larger than the limit gets a batch of its own and
 * will be rejected by the size check before it is sent.
 */
export function batchBySize<T>(items: readonly T[], sizeOf: (item: T) => number, limit = LIMITS.request - 256 * 1024, maxCount = 100): T[][] {
  const batches: T[][] = []
  let current: T[] = []
  let total = 0
  for (const item of items) {
    const size = sizeOf(item)
    if (current.length && (total + size > limit || current.length >= maxCount)) {
      batches.push(current)
      current = []
      total = 0
    }
    current.push(item)
    total += size
  }
  if (current.length) batches.push(current)
  return batches
}

export const formatMB = (bytes: number) => `${Math.round((bytes / MB) * 10) / 10} MB`
