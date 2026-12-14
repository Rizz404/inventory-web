import { ApiError } from '@/api/client'

const EXT: Record<string, string> = {
  'application/pdf': 'pdf',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
}

/** `prefix_YYYY-MM-DD_HH-MM-SS.ext`, matching the backend's own naming. */
export function fallbackName(prefix: string, ext: string, now = new Date()) {
  const p = (n: number) => String(n).padStart(2, '0')
  const stamp = `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}_${p(now.getHours())}-${p(now.getMinutes())}-${p(now.getSeconds())}`
  return `${prefix}_${stamp}.${ext}`
}

/** Filename from `Content-Disposition` (quoted, unquoted or RFC 5987 `filename*`). */
export function filenameFrom(header: string | null) {
  if (!header) return null
  const star = /filename\*\s*=\s*(?:UTF-8'')?([^;]+)/i.exec(header)
  if (star) {
    const raw = star[1].trim().replace(/^"|"$/g, '')
    try {
      return decodeURIComponent(raw)
    } catch {
      return raw
    }
  }
  const plain = /filename\s*=\s*("?)([^";]+)\1/i.exec(header)
  return plain ? plain[2].trim() : null
}

/**
 * Turn an export response into a saved file. A failed export comes back as a JSON envelope, not a
 * file, so the content type is checked before saving.
 */
export async function saveExport(res: Response, prefix: string, fallbackExt: string) {
  const type = (res.headers.get('content-type') ?? '').split(';')[0].trim()
  if (type.includes('json')) {
    const body = await res.json().catch(() => null)
    throw new ApiError(res.ok ? 500 : res.status, body)
  }
  const name = filenameFrom(res.headers.get('content-disposition')) ?? fallbackName(prefix, EXT[type] ?? fallbackExt)
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return name
}
