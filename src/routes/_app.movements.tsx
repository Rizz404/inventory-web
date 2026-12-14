import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '@/api/resources'
import { SORT } from '@/api/sort'
import type { AssetMovement } from '@/api/types'
import { requireRole, useCan } from '@/auth'
import { DateRange, FilterSelect, ListToolbar } from '@/components/ListToolbar'
import { ExportMenu } from '@/components/ExportMenu'
import { InsightsLink } from '@/components/InsightsLink'
import { PageHeader } from '@/components/PageHeader'
import { EditRowButton, NewButton } from '@/components/RowButtons'
import { WithDetail } from '@/components/WithDetail'
import { EditMovementForm } from '@/features/movements/EditMovementForm'
import { MovementForm } from '@/features/movements/MovementForm'
import { Pagination } from '@/components/Pagination'
import { Empty, ErrorPanel, Skeleton } from '@/components/QueryState'
import { Waybill } from '@/components/Waybill'
import { day, exportBody, inclusiveEnd, parseList, rfc3339, str, toQuery, type ListSearch } from '@/lib/list'
import { useListDelete } from '@/lib/useListDelete'
import { useLocationOptions, useUserOptions } from '@/lib/options'

const PAGE_SIZE = 20

interface MovementSearch extends ListSearch {
  assetId?: string
  fromLocationId?: string
  toLocationId?: string
  fromUserId?: string
  toUserId?: string
  movedBy?: string
  dateFrom?: string
  dateTo?: string
}

export const Route = createFileRoute('/_app/movements')({
  beforeLoad: requireRole('movements.view'),
  validateSearch: (s: Record<string, unknown>): MovementSearch => ({
    ...parseList(s, SORT.movements),
    assetId: str(s.assetId),
    fromLocationId: str(s.fromLocationId),
    toLocationId: str(s.toLocationId),
    fromUserId: str(s.fromUserId),
    toUserId: str(s.toUserId),
    movedBy: str(s.movedBy),
    dateFrom: day(s.dateFrom),
    dateTo: day(s.dateTo),
  }),
  component: MovementsPage,
})

function MovementsPage() {
  const { t } = useTranslation()
  const s = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const set = (patch: Partial<MovementSearch>) => navigate({ search: (prev) => ({ ...prev, page: undefined, ...patch }) })
  const locations = useLocationOptions()
  const users = useUserOptions()
  const can = useCan()
  const canWrite = can('movements.write')
  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState<AssetMovement | null>(null)
  const del = useListDelete({
    resource: 'movements',
    enabled: can('movements.delete'),
    bulkDelete: (ids) => api.movements.bulkDelete(ids),
    remove: (id) => api.movements.remove(id),
    rowBody: t('delete.movementBody'),
  })

  const query = {
    ...toQuery({ ...s, sortBy: s.sortBy ?? 'movementDate', sortOrder: s.sortOrder ?? 'desc' }, PAGE_SIZE),
    assetId: s.assetId,
    fromLocationId: s.fromLocationId,
    toLocationId: s.toLocationId,
    fromUserId: s.fromUserId,
    toUserId: s.toUserId,
    movedBy: s.movedBy,
    dateFrom: s.dateFrom,
    dateTo: inclusiveEnd(s.dateTo),
  }
  const q = useQuery({
    queryKey: ['movements', 'list', query],
    queryFn: () => api.movements.list(query),
    placeholderData: keepPreviousData,
  })

  const newestFirst = (s.sortBy ?? 'movementDate') === 'movementDate' && (s.sortOrder ?? 'desc') === 'desc' && !s.page
  const latest = new Set<string>()
  if (newestFirst && q.data?.data) {
    const seen = new Set<string>()
    for (const m of q.data.data) {
      if (seen.has(m.assetId)) continue
      seen.add(m.assetId)
      latest.add(m.id)
    }
  }
  // With other filters active, the newest visible row may not be the newest overall; require an asset filter or no filters.
  const narrowed = !!(s.fromLocationId || s.toLocationId || s.fromUserId || s.toUserId || s.movedBy || s.dateFrom || s.dateTo || s.search)
  if (narrowed) latest.clear()

  const filtered = !!(s.search || s.assetId || s.fromLocationId || s.toLocationId || s.fromUserId || s.toUserId || s.movedBy || s.dateFrom || s.dateTo)

  return (
    <>
      <PageHeader
        title={t('nav.movements')}
        actions={
          <>
          <InsightsLink resource="movements" />
          {canWrite && <NewButton onClick={() => setCreating(true)}>{t('moveForm.new')}</NewButton>}
          {can('movements.export') && (
            <ExportMenu
              prefix="asset_movements"
              run={(format) =>
                api.movements.exportList(
                  exportBody(format, s, {
                    assetId: s.assetId,
                    fromLocationId: s.fromLocationId,
                    toLocationId: s.toLocationId,
                    fromUserId: s.fromUserId,
                    toUserId: s.toUserId,
                    movedBy: s.movedBy,
                    dateFrom: rfc3339(query.dateFrom),
                    dateTo: rfc3339(query.dateTo),
                  }),
                )
              }
            />
          )}
          </>
        }
      />
      {creating && <MovementForm assetId={s.assetId} onClose={() => setCreating(false)} />}
      {editing && (
        <WithDetail item={editing} queryKey="movements" fetch={(id) => api.movements.get(id)} onClose={() => setEditing(null)}>
          {(m) => <EditMovementForm movement={m} onClose={() => setEditing(null)} />}
        </WithDetail>
      )}
      <ListToolbar
        search={s.search}
        onSearch={(search) => set({ search })}
        placeholder={t('movements.search')}
        filtered={filtered}
        onClear={() => navigate({ search: {} })}
      >
        <FilterSelect label={t('movements.fromLocation')} anyLabel={t('movements.fromLocation')} value={s.fromLocationId} options={locations} onChange={(fromLocationId) => set({ fromLocationId })} />
        <FilterSelect label={t('movements.toLocation')} anyLabel={t('movements.toLocation')} value={s.toLocationId} options={locations} onChange={(toLocationId) => set({ toLocationId })} />
        <FilterSelect label={t('movements.toUser')} anyLabel={t('movements.toUser')} value={s.toUserId} options={users} onChange={(toUserId) => set({ toUserId })} />
        <FilterSelect label={t('movements.movedBy')} anyLabel={t('movements.movedBy')} value={s.movedBy} options={users} onChange={(movedBy) => set({ movedBy })} />
        <DateRange from={s.dateFrom} to={s.dateTo} onChange={({ from, to }) => set({ dateFrom: from, dateTo: to })} />
      </ListToolbar>
      {del.banner}
      {del.bar}

      {q.isPending ? (
        <Skeleton />
      ) : q.isError ? (
        <ErrorPanel error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <div className={`space-y-3 transition-opacity ${q.isPlaceholderData ? 'opacity-60' : ''}`}>
          <div className="panel px-4">
            {!q.data.data?.length ? (
              <Empty title={t('movements.empty')} />
            ) : (
              <ul className="divide-y divide-rule" aria-label={t('nav.movements')}>
                {q.data.data.map((m) => (

                  <Waybill
                    key={m.id}
                    assetId={m.assetId}
                    tag={m.asset?.assetTag}
                    name={m.asset?.assetName}
                    from={{ location: m.fromLocation?.locationName, person: m.fromUser?.fullName }}
                    to={{ location: m.toLocation?.locationName, person: m.toUser?.fullName }}
                    date={m.movementDate}
                    by={m.movedBy?.fullName}
                    notes={m.notes}
                    select={
                      del.selection && (
                        <input
                          type="checkbox"
                          className="size-4 accent-ink"
                          aria-label={t('table.selectRow')}
                          checked={del.selection.ids.has(m.id)}
                          onChange={() => del.selection?.toggle(m.id)}
                        />
                      )
                    }
                    actions={
                      <>
                        {canWrite && latest.has(m.id) && (
                          <EditRowButton label={t('moveForm.editTitle', { tag: m.asset?.assetTag ?? '' })} onClick={() => setEditing(m)} />
                        )}
                        {del.row(m.id, m.asset?.assetTag ?? '')}
                      </>
                    }
                  />
                ))}
              </ul>
            )}
          </div>
          <Pagination info={q.data.pagination} onPage={(page) => navigate({ search: (prev) => ({ ...prev, page: page > 1 ? page : undefined }) })} />
        </div>
      )}
    </>
  )
}
