import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { api } from '@/api/resources'
import { MapView } from '@/components/map/MapView'
import { formatDateTime } from '@/format'
import {
  AssetInsights,
  CategoryInsights,
  IssueInsights,
  LocationInsights,
  MaintenanceInsights,
  MovementInsights,
  NotificationInsights,
  ScanInsights,
  UserInsights,
} from './panels'

/** Default export so the insights route can lazy-load charts as one chunk. */
export default function ResourceInsights({ resource }: { resource: string }) {
  switch (resource) {
    case 'assets':
      return <AssetInsights />
    case 'users':
      return <UserInsights />
    case 'categories':
      return <CategoryInsights />
    case 'locations':
      return <LocationInsights />
    case 'scan-logs':
      return <ScanInsights map={<ScanMap />} />
    case 'movements':
      return <MovementInsights />
    case 'issues':
      return <IssueInsights />
    case 'maintenance':
      return <MaintenanceInsights />
    case 'notifications':
      return <NotificationInsights />
    default:
      return null
  }
}

/** The latest 100 scans that carry GPS coordinates. */
function ScanMap() {
  const { t } = useTranslation()
  const q = useQuery({
    queryKey: ['scanLogs', 'map'],
    queryFn: () => api.scanLogs.list({ hasCoordinates: true, limit: 100, sortBy: 'scanTimestamp', sortOrder: 'desc' }),
    select: (r) =>
      (r.data ?? []).map((l) => ({
        id: l.id,
        lat: l.scanLocationLat!,
        lng: l.scanLocationLng!,
        label: l.scannedValue,
        sub: `${t(`scanResult.${l.scanResult}`)} · ${formatDateTime(l.scanTimestamp)}`,
        tone: l.scanResult === 'Success' ? ('ok' as const) : ('attention' as const),
      })),
  })
  const pins = q.data ?? []
  return (
    <section aria-labelledby="scan-map" className="panel p-4">
      <h2 id="scan-map" className="mb-3 text-sm font-semibold">
        {t('map.scans')}
      </h2>
      {pins.length === 0 && !q.isPending ? (
        <p className="py-6 text-center text-sm text-ink-2">{t('map.noScans')}</p>
      ) : (
        <MapView label={t('map.scansLabel', { count: pins.length })} pins={pins} />
      )}
    </section>
  )
}
