import { lazy, Suspense, type ComponentProps } from 'react'
import { useTranslation } from 'react-i18next'

// Leaflet (~150 kB with CSS) loads only on screens that render a map.
const LeafletMap = lazy(() => import('./LeafletMap'))

export function MapView(props: ComponentProps<typeof LeafletMap>) {
  const { t } = useTranslation()
  return (
    <Suspense
      fallback={
        <div className="grid w-full place-items-center rounded-md border border-rule bg-paper text-sm text-ink-2" style={{ height: props.height ?? 320 }}>
          {t('map.loading')}
        </div>
      }
    >
      <LeafletMap {...props} />
    </Suspense>
  )
}
