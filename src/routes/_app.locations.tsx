import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '@/api/resources'
import { SORT } from '@/api/sort'
import type { Location } from '@/api/types'
import { requireRole, useCan } from '@/auth'
import { DataTable, type Column } from '@/components/DataTable'
import { ListToolbar } from '@/components/ListToolbar'
import { ImportButton } from '@/components/ImportButton'
import { InsightsLink } from '@/components/InsightsLink'
import { MapView } from '@/components/map/MapView'
import { PageHeader } from '@/components/PageHeader'
import { EditRowButton, NewButton } from '@/components/RowButtons'
import { WithDetail } from '@/components/WithDetail'
import { LocationForm } from '@/features/locations/LocationForm'
import { Empty } from '@/components/QueryState'
import { formatDate } from '@/format'
import { parseList, toQuery, type ListSearch } from '@/lib/list'
import { useListDelete } from '@/lib/useListDelete'

const PAGE_SIZE = 20

export const Route = createFileRoute('/_app/locations')({
  beforeLoad: requireRole('locations.view'),
  validateSearch: (s: Record<string, unknown>): ListSearch => parseList(s, SORT.locations),
  component: LocationsPage,
})

function LocationsPage() {
  const { t } = useTranslation()
  const s = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const set = (patch: Partial<ListSearch>) => navigate({ search: (prev) => ({ ...prev, page: undefined, ...patch }) })

  const can = useCan()
  const [editing, setEditing] = useState<Location | 'new' | null>(null)
  const canWrite = can('locations.write')
  const del = useListDelete({
    resource: 'locations',
    enabled: can('locations.delete'),
    bulkDelete: (ids) => api.locations.bulkDelete(ids),
    remove: (id) => api.locations.remove(id),
  })

  const query = toQuery(s, PAGE_SIZE)
  const q = useQuery({
    queryKey: ['locations', 'list', query],
    queryFn: () => api.locations.list(query),
    placeholderData: keepPreviousData,
  })

  const columns: Column<Location>[] = [
    {
      key: 'code',
      header: t('locations.code'),
      sort: 'locationCode',
      cell: (l) => <span className="code font-bold">{l.locationCode}</span>,
    },
    { key: 'name', header: t('locations.name'), sort: 'locationName', cell: (l) => l.locationName },
    {
      key: 'building',
      header: t('locations.building'),
      sort: 'building',
      className: 'hidden md:table-cell',
      cell: (l) => l.building ?? <span className="text-ink-3">{t('common.none')}</span>,
    },
    {
      key: 'floor',
      header: t('locations.floor'),
      sort: 'floor',
      className: 'hidden md:table-cell',
      cell: (l) => l.floor ?? <span className="text-ink-3">{t('common.none')}</span>,
    },
    {
      key: 'coords',
      header: t('locations.coordinates'),
      className: 'hidden lg:table-cell tabular-nums',
      cell: (l) => <Coordinates location={l} />,
    },
    {
      key: 'created',
      header: t('locations.created'),
      sort: 'createdAt',
      className: 'hidden xl:table-cell tabular-nums',
      cell: (l) => formatDate(l.createdAt),
    },
  ]

  return (
    <>
      <PageHeader title={t('nav.locations')} actions={
          <>
            <InsightsLink resource="locations" />
            {canWrite && <ImportButton kind="locations" />}
            {canWrite && <NewButton onClick={() => setEditing('new')}>{t('locations.new')}</NewButton>}
          </>
        } />
      {editing === 'new' && <LocationForm onClose={() => setEditing(null)} />}
      {editing && editing !== 'new' && (
        <WithDetail item={editing} queryKey="locations" fetch={(id) => api.locations.get(id)} onClose={() => setEditing(null)}>
          {(l) => <LocationForm location={l} onClose={() => setEditing(null)} />}
        </WithDetail>
      )}
      <ListToolbar
        search={s.search}
        onSearch={(search) => set({ search })}
        placeholder={t('locations.search')}
        filtered={!!s.search}
        onClear={() => navigate({ search: {} })}
      />
      <LocationsMap />
      {del.banner}
      {del.bar}
      <DataTable
        label={t('nav.locations')}
        query={q}
        columns={columns}
        sort={s}
        onSort={(sort) => set(sort)}
        onPage={(page) => navigate({ search: (prev) => ({ ...prev, page: page > 1 ? page : undefined }) })}
        selection={del.selection}
        actions={(l) => (
          <>
            {canWrite && <EditRowButton label={t('locations.edit', { code: l.locationCode })} onClick={() => setEditing(l)} />}
            {del.row(l.id, l.locationCode)}
          </>
        )}
        empty={<Empty title={t('locations.empty')} />}
        card={(l) => (
          <>
            <p className="flex items-baseline justify-between gap-2">
              <span className="code font-bold">{l.locationCode}</span>
              <span className="text-xs text-ink-2">{[l.building, l.floor].filter(Boolean).join(' · ')}</span>
            </p>
            <p className="truncate">{l.locationName}</p>
          </>
        )}
      />
    </>
  )
}

function Coordinates({ location: l }: { location: Location }) {
  const { t } = useTranslation()
  if (l.latitude == null || l.longitude == null) return <span className="text-ink-3">{t('locations.noCoordinates')}</span>
  return (
    <span className="code text-xs">
      {l.latitude.toFixed(5)}, {l.longitude.toFixed(5)}
    </span>
  )
}

/** Locations with coordinates on a map (LOC-1); the table below lists the same places as text. */
function LocationsMap() {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const q = useQuery({
    queryKey: ['locations', 'map'],
    queryFn: () => api.locations.list({ limit: 100 }),
    enabled: open,
    select: (r) =>
      (r.data ?? [])
        .filter((l) => l.latitude != null && l.longitude != null)
        .map((l) => ({ id: l.id, lat: l.latitude!, lng: l.longitude!, label: `${l.locationCode} · ${l.locationName}`, sub: [l.building, l.floor].filter(Boolean).join(' · ') })),
  })
  return (
    <details className="mb-4" onToggle={(e) => setOpen((e.currentTarget as HTMLDetailsElement).open)}>
      <summary className="btn w-fit cursor-pointer list-none">{t('map.showLocations')}</summary>
      {open && (
        <div className="mt-3">
          <MapView label={t('map.locationsLabel', { count: q.data?.length ?? 0 })} pins={q.data ?? []} />
        </div>
      )}
    </details>
  )
}
