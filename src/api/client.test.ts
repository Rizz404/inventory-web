import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, request, session, toFormData } from './client'

const store = new Map<string, string>()
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
})

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

let refreshCalls = 0
let refreshOk = true

beforeEach(() => {
  store.clear()
  refreshCalls = 0
  refreshOk = true
  session.set({ accessToken: 'old', refreshToken: 'r1' })
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string, init: RequestInit) => {
      if (input.endsWith('/auth/refresh')) {
        refreshCalls++
        await new Promise((r) => setTimeout(r, 5))
        return refreshOk
          ? json(200, { status: 'success', data: { accessToken: 'new', refreshToken: 'r2', user: {} } })
          : json(401, { status: 'error', message: 'expired' })
      }
      const auth = (init.headers as Record<string, string>).Authorization
      return auth === 'Bearer new'
        ? json(200, { status: 'success', data: input })
        : json(401, { status: 'error', message: 'unauthorized' })
    }),
  )
})

describe('multipart', () => {
  it('serialises objects as JSON strings and skips empty values', () => {
    const fd = toFormData({ categoryCode: 'LAP', translations: [{ langCode: 'en-US', categoryName: 'Laptop' }], parentId: undefined }, {
      image: new Blob(['x'], { type: 'image/png' }),
      none: null,
    })
    expect(fd.get('categoryCode')).toBe('LAP')
    expect(JSON.parse(String(fd.get('translations')))).toEqual([{ langCode: 'en-US', categoryName: 'Laptop' }])
    expect(fd.has('parentId')).toBe(false)
    expect(fd.get('image')).toBeInstanceOf(Blob)
    expect(fd.has('none')).toBe(false)
  })

  it('does not set a JSON content type for FormData bodies', async () => {
    session.set({ accessToken: 'new', refreshToken: 'r1' })
    await request('/categories', { method: 'POST', body: toFormData({ a: 1 }) })
    const init = vi.mocked(fetch).mock.calls.at(-1)![1] as RequestInit
    expect((init.headers as Record<string, string>)['Content-Type']).toBeUndefined()
    expect(init.body).toBeInstanceOf(FormData)
  })
})

describe('request refresh-on-401', () => {
  it('shares one refresh across concurrent 401s and retries each request', async () => {
    const [a, b] = await Promise.all([
      request<{ data: string }>('/assets'),
      request<{ data: string }>('/users'),
    ])
    expect(refreshCalls).toBe(1)
    expect(a.data).toBe('/api/v1/assets')
    expect(b.data).toBe('/api/v1/users')
    expect(session.accessToken).toBe('new')
    expect(session.refreshToken).toBe('r2')
  })

  it('clears the session and ends it when refresh fails', async () => {
    refreshOk = false
    const ended = vi.fn()
    session.onEnd(ended)
    await expect(request('/assets')).rejects.toBeInstanceOf(ApiError)
    expect(refreshCalls).toBe(1)
    expect(session.accessToken).toBeNull()
    expect(session.refreshToken).toBeNull()
    expect(ended).toHaveBeenCalledOnce()
  })

  it('maps validation errors to fields', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      json(400, {
        status: 'error',
        message: 'Validation failed',
        error: [{ field: 'assetTag', tag: 'required', value: '', message: 'required' }],
      }),
    )
    const err = (await request('/assets', { method: 'POST', body: {} }).catch((e) => e)) as ApiError
    expect(err.status).toBe(400)
    expect(err.fields[0].field).toBe('assetTag')
  })
})
