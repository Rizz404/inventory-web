import { createFileRoute } from '@tanstack/react-router'
import { Camera, CameraOff, Flashlight, LoaderCircle, MapPin, ScanLine, Trash2, UploadCloud } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ApiError } from '@/api/client'
import { api } from '@/api/resources'
import type { ScanMethod } from '@/api/types'
import { requireRole } from '@/auth'
import { FormAlert } from '@/components/AuthLayout'
import { ScanResultChip } from '@/components/Chip'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { PageHeader } from '@/components/PageHeader'
import { lookUpTag, toScanEntry, type Lookup } from '@/features/scan/lookup'
import { flushQueue, loadQueue, saveQueue, tally, type QueuedScan } from '@/features/scan/queue'
import { ScanResultCard } from '@/features/scan/ScanResultCard'
import { useCameraScanner } from '@/features/scan/useCameraScanner'
import { useGeolocation } from '@/features/scan/useGeolocation'
import { formatDateTime } from '@/format'
import { useErrorMessage } from '@/lib/errors'
import { useInvalidate } from '@/lib/mutations'

export const Route = createFileRoute('/_app/scan')({
  beforeLoad: requireRole('scan.use'),
  component: ScanPage,
})

const SESSION_KEY = 'inv.scanSession'
const loadSession = (): QueuedScan[] => {
  try {
    const v = JSON.parse(sessionStorage.getItem(SESSION_KEY) ?? '[]')
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}

/**
 * Scan (SCAN-1..4): camera Data Matrix decoding with a manual tag field always available, optional
 * GPS, and a stock-opname session. Each scan is looked up immediately; scan logs queue locally and
 * go to the server in batches, so a weak connection loses nothing.
 */
function ScanPage() {
  const { t } = useTranslation()
  const message = useErrorMessage()
  const invalidate = useInvalidate()
  const geo = useGeolocation()
  const input = useRef<HTMLInputElement>(null)
  const [tag, setTag] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lookup, setLookup] = useState<Lookup | null>(null)
  const [session, setSession] = useState<QueuedScan[]>(loadSession)
  const [queue, setQueue] = useState<QueuedScan[]>(() => loadQueue())
  const [syncing, setSyncing] = useState(false)
  const [syncError, setSyncError] = useState<string | null>(null)
  const [clearing, setClearing] = useState(false)

  useEffect(() => saveQueue(queue), [queue])
  useEffect(() => {
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session))
    } catch {
      // Not critical: the session list is a convenience.
    }
  }, [session])
  const inFlight = useRef(false)
  const failures = useRef(0)
  const [retryAt, setRetryAt] = useState(0)

  const sync = useCallback(async () => {
    // A ref, not state: the timer, the online event and the button can all fire before a re-render.
    if (inFlight.current) return
    const queued = loadQueue()
    if (!queued.length) return
    inFlight.current = true
    setSyncing(true)
    setSyncError(null)
    try {
      // Resolve scans made offline first; stop if the network is still down.
      const resolved: QueuedScan[] = []
      for (const item of queued) {
        if (!item.pending) {
          resolved.push(item)
          continue
        }
        const l = await lookUpTag(item.scannedValue)
        resolved.push({ ...item, ...toScanEntry(l, item.scanMethod, item.scanLocationLat != null ? { lat: item.scanLocationLat, lng: item.scanLocationLng! } : undefined), pending: false })
      }
      const r = await flushQueue(resolved, (batch) => api.scanLogs.bulkCreate(batch))
      const sentKeys = new Set(resolved.slice(0, r.sent).map((p) => p.key))
      // A batch the API rejects outright (validation, conflict) will never succeed: drop it and say so.
      const rejected = r.error instanceof ApiError && r.error.status >= 400 && r.error.status < 500 && ![401, 408, 429].includes(r.error.status)
      const dropKeys = rejected ? new Set(r.remaining.slice(0, 100).map((p) => p.key)) : new Set<string>()
      const byKey = new Map(resolved.map((i) => [i.key, i]))
      // Scans added during the flush stay; resolved ones replace their pending originals.
      setQueue((q) => q.filter((i) => !sentKeys.has(i.key) && !dropKeys.has(i.key)).map((i) => byKey.get(i.key) ?? i))
      setSession((s) => s.map((i) => byKey.get(i.key) ?? i))
      if (r.error) {
        failures.current += 1
        setSyncError(rejected ? t('scan.syncRejected', { count: dropKeys.size, error: message(r.error) }) : message(r.error))
      } else failures.current = 0
      if (r.sent) await invalidate('scanLogs')
    } catch (e) {
      failures.current += 1
      setSyncError(message(e))
    } finally {
      inFlight.current = false
      setSyncing(false)
      // Exponential backoff after failures: 3 s, 6 s, 12 s … up to 2 minutes.
      setRetryAt(Date.now() + Math.min(120_000, 3000 * 2 ** failures.current))
    }
  }, [message, invalidate, t])

  // Send queued scans while there are any, and as soon as the connection returns.
  useEffect(() => {
    if (!queue.length) return
    const h = setTimeout(sync, Math.max(3000, retryAt - Date.now()))
    return () => clearTimeout(h)
  }, [queue.length, retryAt, sync])
  useEffect(() => {
    window.addEventListener('online', sync)
    return () => window.removeEventListener('online', sync)
  }, [sync])

  const handle = useCallback(
    async (raw: string, method: ScanMethod) => {
      setBusy(true)
      setError(null)
      const coords = geo.current() ?? undefined
      const base = { key: crypto.randomUUID(), at: new Date().toISOString() }
      try {
        const l = await lookUpTag(raw)
        setLookup(l)
        const item: QueuedScan = { ...toScanEntry(l, method, coords), ...base }
        setQueue((q) => [...q, item])
        setSession((s) => [item, ...s].slice(0, 500))
      } catch (err) {
        if (err instanceof ApiError) return setError(message(err))
        // Offline: keep the scan and look it up when the connection returns (SCAN-4).
        const tag = raw.trim().toUpperCase()
        if (!tag) return
        const item: QueuedScan = { ...toScanEntry({ result: 'Asset Not Found', tag }, method, coords), ...base, pending: true }
        setQueue((q) => [...q, item])
        setSession((s) => [item, ...s].slice(0, 500))
        setError(t('scan.offlineQueued', { tag }))
      } finally {
        setBusy(false)
      }
    },
    [geo, message, t],
  )

  const camera = useCameraScanner(useCallback((text: string) => void handle(text, 'DATA_MATRIX'), [handle]))
  const counts = tally(session)

  return (
    <>
      <PageHeader title={t('nav.scan')}>{t('scan.intro')}</PageHeader>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
        <div className="space-y-4">
          <section aria-labelledby="camera" className="panel space-y-3 p-4">
            <h2 id="camera" className="font-semibold">
              {t('scan.camera')}
            </h2>
            <div className="relative aspect-square overflow-hidden rounded-md bg-ink">
              <video ref={camera.video} className="size-full object-cover" playsInline muted aria-label={t('scan.cameraView')} />
              {camera.state === 'scanning' ? (
                <div aria-hidden className="pointer-events-none absolute inset-[15%] rounded-md border-2 border-sticker shadow-[0_0_0_9999px_rgb(21_21_21/0.35)]" />
              ) : (
                <div className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-paper">
                  {camera.state === 'starting' ? (
                    <LoaderCircle size={22} className="animate-spin" aria-hidden />
                  ) : (
                    <p>{t(`scan.cameraState.${camera.state}`)}</p>
                  )}
                </div>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {camera.state === 'scanning' ? (
                <button type="button" className="btn" onClick={camera.stop}>
                  <CameraOff size={15} aria-hidden />
                  {t('scan.stopCamera')}
                </button>
              ) : (
                <button type="button" className="btn btn-primary" onClick={camera.start} disabled={camera.state === 'starting'}>
                  <Camera size={15} aria-hidden />
                  {t('scan.startCamera')}
                </button>
              )}
              {camera.torch.supported && (
                <button type="button" className="btn" aria-pressed={camera.torch.on} onClick={camera.toggleTorch}>
                  <Flashlight size={15} aria-hidden />
                  {t('scan.torch')}
                </button>
              )}
              <button
                type="button"
                className="btn"
                aria-pressed={geo.state === 'on' || geo.state === 'asking'}
                onClick={geo.state === 'off' || geo.state === 'denied' || geo.state === 'unavailable' ? geo.enable : geo.disable}
              >
                <MapPin size={15} aria-hidden />
                {t(`scan.gps.${geo.state}`)}
              </button>
            </div>
          </section>

          <form
            className="panel space-y-3 p-4"
            onSubmit={(e) => {
              e.preventDefault()
              if (!tag.trim()) return
              void handle(tag, 'MANUAL_INPUT').then(() => {
                setTag('')
                input.current?.focus()
              })
            }}
          >
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium">{t('scan.tag')}</span>
              <input
                ref={input}
                className="field code h-11 text-lg uppercase"
                value={tag}
                onChange={(e) => setTag(e.target.value)}
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
                enterKeyHint="search"
                placeholder="LAP-00001"
              />
            </label>
            <p className="text-xs text-ink-2">{t('scan.manualHint')}</p>
            {error && <FormAlert>{error}</FormAlert>}
            <button type="submit" className="btn" disabled={busy || !tag.trim()}>
              {busy ? <LoaderCircle size={16} className="animate-spin" aria-hidden /> : <ScanLine size={16} aria-hidden />}
              {t('scan.lookUp')}
            </button>
          </form>
        </div>

        <div className="space-y-6">
          <div>{lookup && <ScanResultCard key={`${lookup.tag}-${lookup.result}-${session.length}`} lookup={lookup} />}</div>

          <section aria-labelledby="session" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="session" className="font-semibold">
                {t('scan.session')}
              </h2>
              <span className="flex flex-wrap items-center gap-2 text-sm">
                <span className="text-ink-2" aria-live="polite">
                  {syncing ? t('scan.syncing') : queue.length ? t('scan.pending', { count: queue.length }) : t('scan.synced')}
                </span>
                {queue.length > 0 && !syncing && (
                  <button type="button" className="btn h-8" onClick={sync}>
                    <UploadCloud size={15} aria-hidden />
                    {t('scan.syncNow')}
                  </button>
                )}
                {session.length > 0 && (
                  <button type="button" className="btn btn-ghost h-8" onClick={() => setClearing(true)}>
                    <Trash2 size={15} aria-hidden />
                    {t('scan.newSession')}
                  </button>
                )}
              </span>
            </div>
            {syncError && (
              <p role="alert" className="rounded-md bg-sticker-tint px-3 py-2 text-sm text-sticker-ink">
                {t('scan.syncFailed', { error: syncError })}
              </p>
            )}
            <dl className="panel grid grid-cols-3 divide-x divide-rule text-center">
              <div className="p-3">
                <dt className="text-xs text-ink-2">{t('scan.scanned')}</dt>
                <dd className="text-2xl font-semibold tabular-nums">{counts.unique}</dd>
              </div>
              <div className="p-3">
                <dt className="text-xs text-ink-2">{t('scan.foundCount')}</dt>
                <dd className="text-2xl font-semibold text-ledger tabular-nums">{counts.found}</dd>
              </div>
              <div className="p-3">
                <dt className="text-xs text-ink-2">{t('scan.missingCount')}</dt>
                <dd className={`text-2xl font-semibold tabular-nums ${counts.missing ? 'text-sticker-ink' : ''}`}>{counts.missing}</dd>
              </div>
            </dl>
            {session.length === 0 ? (
              <p className="panel p-4 text-sm text-ink-2">{t('scan.sessionEmpty')}</p>
            ) : (
              <ul className="panel max-h-96 divide-y divide-rule overflow-y-auto" aria-label={t('scan.session')}>
                {session.map((s) => (
                  <li key={s.key} className="flex items-center justify-between gap-2 px-4 py-2 text-sm">
                    <span className="min-w-0">
                      <span className="code block truncate font-bold">{s.scannedValue}</span>
                      <span className="text-xs text-ink-2">
                        {formatDateTime(s.at)} · {t(`scanMethod.${s.scanMethod}`)}
                        {s.scanLocationLat != null && ' · GPS'}
                      </span>
                    </span>
                    {s.pending ? <span className="text-xs text-ink-2">{t('scan.pendingLookup')}</span> : <ScanResultChip value={s.scanResult} />}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
      {clearing && (
        <ConfirmDialog
          danger={false}
          title={t('scan.newSession')}
          body={t('scan.newSessionBody')}
          confirmLabel={t('scan.newSession')}
          onClose={() => setClearing(false)}
          onConfirm={async () => {
            setSession([])
            setLookup(null)
          }}
        />
      )}
    </>
  )
}
