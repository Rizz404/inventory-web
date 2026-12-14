import type { ApiErrorBody, AuthResponse, ValidationError } from './types'

const BASE = '/api/v1'
const REFRESH_KEY = 'inv.refreshToken'

export class ApiError extends Error {
  readonly status: number
  readonly fields: ValidationError[]

  constructor(status: number, body: Partial<ApiErrorBody> | null) {
    super(body?.message || `HTTP ${status}`)
    this.status = status
    this.fields = Array.isArray(body?.error) ? body.error : []
  }
}

// Access token lives in memory only; the refresh token must survive reloads and the
// backend has no httpOnly cookie, so it goes to localStorage.
let accessToken: string | null = null
let language = 'en-US'
let refreshing: Promise<boolean> | null = null
let onSessionEnd: () => void = () => {}

export const session = {
  get accessToken() {
    return accessToken
  },
  get refreshToken() {
    return localStorage.getItem(REFRESH_KEY)
  },
  set(auth: Pick<AuthResponse, 'accessToken' | 'refreshToken'>) {
    accessToken = auth.accessToken
    localStorage.setItem(REFRESH_KEY, auth.refreshToken)
  },
  clear() {
    accessToken = null
    localStorage.removeItem(REFRESH_KEY)
  },
  onEnd(fn: () => void) {
    onSessionEnd = fn
  },
}

export function setApiLanguage(lang: string) {
  language = lang
}

export type Query = Record<string, string | number | boolean | undefined | null>

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'
  query?: Query
  body?: unknown
  /** Return the raw Response (file exports). */
  raw?: boolean
  signal?: AbortSignal
}

function url(path: string, query?: Query) {
  const params = new URLSearchParams()
  for (const [k, v] of Object.entries(query ?? {})) {
    if (v !== undefined && v !== null && v !== '') params.set(k, String(v))
  }
  const qs = params.toString()
  return `${BASE}${path}${qs ? `?${qs}` : ''}`
}

function send(path: string, opts: RequestOptions) {
  const headers: Record<string, string> = { 'Accept-Language': language }
  // FormData sets its own multipart boundary, so Content-Type must stay unset for it.
  const multipart = opts.body instanceof FormData
  if (opts.body !== undefined && !multipart) headers['Content-Type'] = 'application/json'
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`
  return fetch(url(path, opts.query), {
    method: opts.method ?? 'GET',
    headers,
    body: opts.body === undefined ? undefined : multipart ? (opts.body as FormData) : JSON.stringify(opts.body),
    signal: opts.signal,
  })
}

/**
 * Build a multipart body. Arrays and objects become JSON strings (the backend parses e.g.
 * `translations` that way); files are appended as-is; undefined values are skipped.
 */
export function toFormData(fields: Record<string, unknown>, files: Record<string, Blob | File | null | undefined> = {}) {
  const fd = new FormData()
  for (const [k, v] of Object.entries(fields)) {
    if (v === undefined || v === null) continue
    fd.append(k, typeof v === 'object' ? JSON.stringify(v) : String(v))
  }
  for (const [k, f] of Object.entries(files)) if (f) fd.append(k, f)
  return fd
}

/** Exchange the stored refresh token once; concurrent callers share the same attempt. */
export function refreshSession(): Promise<boolean> {
  refreshing ??= (async () => {
    const token = session.refreshToken
    if (!token) return false
    try {
      const res = await send('/auth/refresh', { method: 'POST', body: { refreshToken: token } })
      if (!res.ok) throw new ApiError(res.status, null)
      const json = (await res.json()) as { data: AuthResponse }
      session.set(json.data)
      return true
    } catch {
      session.clear()
      onSessionEnd()
      return false
    }
  })().finally(() => {
    refreshing = null
  })
  return refreshing
}

export async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  let res = await send(path, opts)
  if (res.status === 401 && !path.startsWith('/auth/') && session.refreshToken) {
    if (await refreshSession()) res = await send(path, opts)
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as Partial<ApiErrorBody> | null
    throw new ApiError(res.status, body)
  }
  if (opts.raw) return res as T
  return (await res.json()) as T
}
