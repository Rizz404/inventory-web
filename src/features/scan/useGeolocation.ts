import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

export type GeoState = 'off' | 'asking' | 'on' | 'denied' | 'unavailable'
const KEY = 'inv.scanGps'

/**
 * Opt-in GPS for scan logs (SCAN-2). Watches position while enabled and remembers the choice.
 * Scans are logged without coordinates when GPS is off or not yet fixed.
 */
export function useGeolocation() {
  const [state, setState] = useState<GeoState>(() =>
    localStorage.getItem(KEY) !== 'on' ? 'off' : typeof navigator !== 'undefined' && navigator.geolocation ? 'asking' : 'unavailable',
  )
  const coords = useRef<{ lat: number; lng: number } | null>(null)
  const watch = useRef<number | null>(null)

  const disable = useCallback(() => {
    if (watch.current != null) navigator.geolocation?.clearWatch(watch.current)
    watch.current = null
    coords.current = null
    localStorage.removeItem(KEY)
    setState('off')
  }, [])

  const startWatch = useCallback(() => {
    if (!navigator.geolocation) return false
    if (watch.current != null) navigator.geolocation.clearWatch(watch.current)
    localStorage.setItem(KEY, 'on')
    watch.current = navigator.geolocation.watchPosition(
      (p) => {
        coords.current = { lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6) }
        setState('on')
      },
      (err) => {
        // A timeout is temporary: keep watching. Denial ends the opt-in.
        if (err.code === err.TIMEOUT) return
        if (watch.current != null) navigator.geolocation.clearWatch(watch.current)
        watch.current = null
        coords.current = null
        localStorage.removeItem(KEY)
        setState(err.code === err.PERMISSION_DENIED ? 'denied' : 'unavailable')
      },
      { enableHighAccuracy: true, maximumAge: 30_000, timeout: 20_000 },
    )
    return true
  }, [])

  const enable = useCallback(() => {
    setState(startWatch() ? 'asking' : 'unavailable')
  }, [startWatch])

  // Resume a remembered opt-in (initial state is already 'asking').
  useEffect(() => {
    if (localStorage.getItem(KEY) === 'on') startWatch()
    return () => {
      if (watch.current != null) navigator.geolocation?.clearWatch(watch.current)
    }
  }, [startWatch])

  const current = useCallback(() => coords.current, [])
  return useMemo(() => ({ state, enable, disable, current }), [state, enable, disable, current])
}
