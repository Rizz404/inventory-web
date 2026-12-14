import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useRef } from 'react'

export interface Pin {
  id: string
  lat: number
  lng: number
  label: string
  /** Optional detail line in the popup. */
  sub?: string
  tone?: 'ink' | 'ok' | 'attention'
}

const TONE = { ink: '#151515', ok: '#1f6f5c', attention: '#ff5a1f' }

// Circle markers avoid Leaflet's default PNG icons, which break under bundlers.
function marker(p: Pin) {
  const m = L.circleMarker([p.lat, p.lng], { radius: 7, color: '#ffffff', weight: 2, fillColor: TONE[p.tone ?? 'ink'], fillOpacity: 1 })
  const popup = document.createElement('div')
  const title = document.createElement('strong')
  title.textContent = p.label
  popup.append(title)
  if (p.sub) {
    const sub = document.createElement('div')
    sub.textContent = p.sub
    popup.append(sub)
  }
  return m.bindPopup(popup)
}

/**
 * Minimal Leaflet wrapper (FND-11) with OpenStreetMap tiles. Read-only pins, or a click-to-set
 * picker when `onPick` is given. The map is decorative for assistive tech; callers always render
 * the same data as text (a list or coordinate inputs).
 */
export default function LeafletMap({
  pins = [],
  picked,
  onPick,
  height = 320,
  label,
}: {
  pins?: Pin[]
  picked?: { lat: number; lng: number } | null
  onPick?: (p: { lat: number; lng: number }) => void
  height?: number
  label: string
}) {
  const el = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null)
  const layer = useRef<L.LayerGroup | null>(null)
  const pick = useRef<L.CircleMarker | null>(null)
  const onPickRef = useRef(onPick)
  useEffect(() => {
    onPickRef.current = onPick
  }, [onPick])

  useEffect(() => {
    if (!el.current) return
    const m = L.map(el.current, { center: [-6.2, 106.82], zoom: 11, scrollWheelZoom: false, attributionControl: true })
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(m)
    layer.current = L.layerGroup().addTo(m)
    m.on('click', (e: L.LeafletMouseEvent) => onPickRef.current?.({ lat: +e.latlng.lat.toFixed(6), lng: +e.latlng.lng.toFixed(6) }))
    map.current = m
    return () => {
      m.remove()
      map.current = null
    }
  }, [])

  // Pins: redraw and fit the view when they change.
  useEffect(() => {
    const m = map.current
    const g = layer.current
    if (!m || !g) return
    g.clearLayers()
    pins.forEach((p) => marker(p).addTo(g))
    if (pins.length === 1) m.setView([pins[0].lat, pins[0].lng], 15)
    else if (pins.length > 1) m.fitBounds(L.latLngBounds(pins.map((p) => [p.lat, p.lng])), { padding: [24, 24], maxZoom: 16 })
  }, [pins])

  // Picked point (coordinate picker).
  useEffect(() => {
    const m = map.current
    if (!m) return
    pick.current?.remove()
    pick.current = null
    if (picked) {
      pick.current = L.circleMarker([picked.lat, picked.lng], { radius: 9, color: '#151515', weight: 2, fillColor: TONE.attention, fillOpacity: 1 }).addTo(m)
      if (!m.getBounds().contains([picked.lat, picked.lng])) m.setView([picked.lat, picked.lng], Math.max(m.getZoom(), 15))
    }
  }, [picked])

  return (
    <div
      ref={el}
      role="group"
      aria-label={label}
      className={`relative z-0 w-full overflow-hidden rounded-md border border-rule ${onPick ? 'cursor-crosshair' : ''}`}
      style={{ height }}
    />
  )
}
