import { keepPreviousData, useQueries, useQuery } from '@tanstack/react-query'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { MAINTENANCE_TYPES, SCHEDULE_STATES } from '@/api/enums'
import { api } from '@/api/resources'
import { SORT } from '@/api/sort'
import type { MaintenanceRecord, MaintenanceSchedule, MaintenanceType, ScheduleState } from '@/api/types'
import { requireRole, useCan } from '@/auth'
import { ResultChip, ScheduleStateChip } from '@/components/Chip'
import { DataTable, type Column } from '@/components/DataTable'
import { DateRange, FilterSelect, ListToolbar } from '@/components/ListToolbar'
import { ExportMenu } from '@/components/ExportMenu'
import { ImportButton } from '@/components/ImportButton'
import { InsightsLink } from '@/components/InsightsLink'
import { PageHeader } from '@/components/PageHeader'
import { EditRowButton, NewButton } from '@/components/RowButtons'
import { WithDetail } from '@/components/WithDetail'
import { RecordForm } from '@/features/maintenance/RecordForm'
import { ScheduleForm } from '@/features/maintenance/ScheduleForm'
import { ScheduleStateMenu } from '@/features/maintenance/ScheduleStateMenu'
import { Empty } from '@/components/QueryState'
import { Tabs } from '@/components/Tabs'
import { formatAmount, formatDate } from '@/format'
import { day, exportBody, parseList, pick, str, toQuery, today, type ListSearch } from '@/lib/list'
import { withCount } from '@/lib/facets'
import { useListDelete } from '@/lib/useListDelete'
import { useAssetOptions, useUserOptions } from '@/lib/options'

const PAGE_SIZE = 20
const TABS = ['schedules', 'records'] as const
type Tab = (typeof TABS)[number]

interface MaintenanceSearch extends ListSearch {
  tab?: Tab
  view?: 'upcoming' | 'overdue'
  assetId?: string
  maintenanceType?: MaintenanceType
  state?: ScheduleState
  createdBy?: string
  performedByUser?: string
  vendorName?: string
  fromDate?: string
  toDate?: string
}

export const Route = createFileRoute('/_app/maintenance')({
  beforeLoad: requireRole('maintenance.view'),
  validateSearch: (s: Record<string, unknown>): MaintenanceSearch => {
    const tab = pick(TABS, s.tab)
    return {
      ...parseList(s, tab === 'records' ? SORT.records : SORT.schedules),
      tab,
      view: pick(['upcoming', 'overdue'] as const, s.view),
      assetId: str(s.assetId),
      maintenanceType: pick(MAINTENANCE_TYPES, s.maintenanceType),
      state: pick(SCHEDULE_STATES, s.state),
      createdBy: str(s.createdBy),
      performedByUser: str(s.performedByUser),
      vendorName: str(s.vendorName),
      fromDate: day(s.fromDate),
      toDate: day(s.toDate),
    }
  },
  component: MaintenancePage,
})

function MaintenancePage() {
  const { t } = useTranslation()
  const s = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const tab = s.tab ?? 'schedules'
  const totals = useQueries({
    queries: [
      { queryKey: ['schedules', 'count', {}], queryFn: () => api.schedules.count(), select: (r: { data: number }) => r.data },
      { queryKey: ['records', 'count', {}], queryFn: () => api.records.count(), select: (r: { data: number }) => r.data },
    ],
  })

  return (
    <>
      <PageHeader title={t('nav.maintenance')} actions={<InsightsLink resource="maintenance" />} />
      <Tabs
        id="maintenance-tabs"
        label={t('nav.maintenance')}
        value={tab}
        options={TABS.map((v, i) => ({ value: v, label: withCount(t(`maintenance.${v}`), totals[i].data) }))}
        onChange={(next) => navigate({ search: { tab: next === 'schedules' ? undefined : next } })}
      />
      <div role="tabpanel" tabIndex={0} id="maintenance-tabs-panel" aria-labelledby={`maintenance-tabs-${tab}`}>
        {tab === 'schedules' ? <Schedules /> : <Records />}
      </div>
    </>
  )
}

function useSetter() {
  const navigate = useNavigate({ from: Route.fullPath })
  return {
    navigate,
    set: (patch: Partial<MaintenanceSearch>) => navigate({ search: (prev) => ({ ...prev, page: undefined, ...patch }) }),
    page: (page: number) => navigate({ search: (prev) => ({ ...prev, page: page > 1 ? page : undefined }) }),
  }
}

function Schedules() {
  const { t } = useTranslation()
  const s = Route.useSearch()
  const { navigate, set, page } = useSetter()
  const assets = useAssetOptions()
  const users = useUserOptions()
  const can = useCan()
  const canWrite = can('maintenance.write')
  const [editing, setEditing] = useState<MaintenanceSchedule | 'new' | null>(null)
  const del = useListDelete({
    resource: 'schedules',
    enabled: can('maintenance.delete'),
    bulkDelete: (ids) => api.schedules.bulkDelete(ids),
    remove: (id) => api.schedules.remove(id),
  })

  // Upcoming = active and due within 30 days; overdue = active and past due.
  const range =
    s.view === 'upcoming'
      ? { fromDate: today(), toDate: today(30), state: 'Active' as const }
      : s.view === 'overdue'
        ? { fromDate: undefined, toDate: today(-1), state: 'Active' as const }
        : { fromDate: s.fromDate, toDate: s.toDate, state: s.state }
  const query = {
    ...toQuery(s.view ? { ...s, sortBy: 'nextScheduledDate', sortOrder: 'asc' } : s, PAGE_SIZE),
    assetId: s.assetId,
    maintenanceType: s.maintenanceType,
    createdBy: s.createdBy,
    ...range,
  }
  const q = useQuery({
    queryKey: ['schedules', 'list', query],
    queryFn: () => api.schedules.list(query),
    placeholderData: keepPreviousData,
  })

  const columns: Column<MaintenanceSchedule>[] = [
    {
      key: 'title',
      header: t('maintenance.title'),
      className: 'max-w-80',
      cell: (m) => (
        <>
          <span className="block truncate font-medium">{m.title}</span>
          <span className="block text-xs text-ink-2">{t(`maintenanceType.${m.maintenanceType}`)}</span>
        </>
      ),
    },
    { key: 'asset', header: t('maintenance.asset'), className: 'hidden md:table-cell', cell: (m) => <AssetRef id={m.assetId} tag={m.asset?.assetTag} /> },
    {
      key: 'next',
      header: t('maintenance.next'),
      sort: 'nextScheduledDate',
      className: 'tabular-nums',
      cell: (m) => {
        const overdue = m.state === 'Active' && m.nextScheduledDate.slice(0, 10) < today()
        return <span className={overdue ? 'font-semibold text-sticker-ink' : ''}>{formatDate(m.nextScheduledDate)}</span>
      },
    },
    {
      key: 'interval',
      header: t('maintenance.type'),
      className: 'hidden lg:table-cell',
      cell: (m) =>
        m.isRecurring && m.intervalValue && m.intervalUnit
          ? t('maintenance.recurring', { value: m.intervalValue, unit: t(`intervalUnit.${m.intervalUnit}`) })
          : t('maintenance.oneOff'),
    },
    { key: 'state', header: t('maintenance.state'), sort: 'state', cell: (m) => <ScheduleStateChip value={m.state} /> },
    {
      key: 'cost',
      header: t('maintenance.estimatedCost'),
      className: 'hidden xl:table-cell tabular-nums text-right',
      cell: (m) => formatAmount(m.estimatedCost) ?? <span className="text-ink-3">{t('common.none')}</span>,
    },
  ]

  return (
    <>
      <ListToolbar
        search={s.search}
        onSearch={(search) => set({ search })}
        placeholder={t('maintenance.search')}
        filtered={!!(s.search || s.view || s.assetId || s.maintenanceType || s.state || s.createdBy || s.fromDate || s.toDate)}
        onClear={() => navigate({ search: {} })}
      >
        {canWrite && (
          <span className="order-last">
            <NewButton onClick={() => setEditing('new')}>{t('scheduleForm.open')}</NewButton>
          </span>
        )}
        {can('maintenance.export') && (
          <span className="order-last ml-auto">
            <ExportMenu
              prefix="maintenance_schedules"
              run={(format) =>
                api.schedules.exportList(
                  exportBody(format, s, { assetId: s.assetId, maintenanceType: s.maintenanceType, createdBy: s.createdBy, ...range }),
                )
              }
            />
          </span>
        )}
        <FilterSelect
          label={t('maintenance.view')}
          anyLabel={t('maintenance.all')}
          value={s.view}
          options={[
            { value: 'upcoming', label: t('maintenance.upcoming') },
            { value: 'overdue', label: t('maintenance.overdue') },
          ]}
          onChange={(view) => set({ view, state: undefined, fromDate: undefined, toDate: undefined })}
        />
        <FilterSelect label={t('maintenance.asset')} anyLabel={t('maintenance.anyAsset')} value={s.assetId} options={assets} onChange={(assetId) => set({ assetId })} />
        <FilterSelect
          label={t('maintenance.type')}
          anyLabel={t('maintenance.anyType')}
          value={s.maintenanceType}
          options={MAINTENANCE_TYPES.map((v) => ({ value: v, label: t(`maintenanceType.${v}`) }))}
          onChange={(maintenanceType) => set({ maintenanceType })}
        />
        {!s.view && (
          <>
            <FilterSelect
              label={t('maintenance.state')}
              anyLabel={t('maintenance.anyState')}
              value={s.state}
              options={SCHEDULE_STATES.map((v) => ({ value: v, label: t(`scheduleState.${v}`) }))}
              onChange={(state) => set({ state })}
            />
            <FilterSelect label={t('maintenance.createdBy')} anyLabel={t('issues.anyone')} value={s.createdBy} options={users} onChange={(createdBy) => set({ createdBy })} />
            <DateRange from={s.fromDate} to={s.toDate} onChange={({ from, to }) => set({ fromDate: from, toDate: to })} />
          </>
        )}
      </ListToolbar>
      {editing === 'new' && <ScheduleForm assetId={s.assetId} onClose={() => setEditing(null)} />}
      {editing && editing !== 'new' && (
        <WithDetail item={editing} queryKey="schedules" fetch={(id) => api.schedules.get(id)} onClose={() => setEditing(null)}>
          {(m) => <ScheduleForm schedule={m} onClose={() => setEditing(null)} />}
        </WithDetail>
      )}
      {del.banner}
      {del.bar}
      <DataTable
        label={t('maintenance.schedules')}
        query={q}
        columns={columns}
        sort={s}
        onSort={(sort) => set({ ...sort, view: undefined })}
        onPage={page}
        selection={del.selection}
        actions={(m) => (
          <>
            {canWrite && <ScheduleStateMenu schedule={m} />}
            {canWrite && <EditRowButton label={t('scheduleForm.edit')} onClick={() => setEditing(m)} />}
            {del.row(m.id, m.title)}
          </>
        )}
        empty={<Empty title={t('maintenance.emptySchedules')} />}
        card={(m) => (
          <>
            <p className="flex items-start justify-between gap-2">
              <span className="min-w-0 font-medium">{m.title}</span>
              <ScheduleStateChip value={m.state} />
            </p>
            <p className="mt-1 text-xs text-ink-2">
              {m.asset?.assetTag && <span className="code mr-2">{m.asset.assetTag}</span>}
              {formatDate(m.nextScheduledDate)}
            </p>
          </>
        )}
      />
    </>
  )
}

function Records() {
  const { t } = useTranslation()
  const s = Route.useSearch()
  const { navigate, set, page } = useSetter()
  const assets = useAssetOptions()
  const users = useUserOptions()
  const can = useCan()
  const canWrite = can('maintenance.write')
  const [editing, setEditing] = useState<MaintenanceRecord | 'new' | null>(null)
  const del = useListDelete({
    resource: 'records',
    enabled: can('maintenance.delete'),
    bulkDelete: (ids) => api.records.bulkDelete(ids),
    remove: (id) => api.records.remove(id),
  })

  const query = {
    ...toQuery(s, PAGE_SIZE),
    assetId: s.assetId,
    performedByUser: s.performedByUser,
    vendorName: s.vendorName,
    fromDate: s.fromDate,
    toDate: s.toDate,
  }
  const q = useQuery({
    queryKey: ['records', 'list', query],
    queryFn: () => api.records.list(query),
    placeholderData: keepPreviousData,
  })

  const columns: Column<MaintenanceRecord>[] = [
    {
      key: 'title',
      header: t('maintenance.title'),
      className: 'max-w-80',
      cell: (r) => (
        <>
          <span className="block truncate font-medium">{r.title}</span>
          {r.schedule && <span className="block truncate text-xs text-ink-2">{r.schedule.title}</span>}
        </>
      ),
    },
    { key: 'asset', header: t('maintenance.asset'), className: 'hidden md:table-cell', cell: (r) => <AssetRef id={r.assetId} tag={r.asset?.assetTag} /> },
    { key: 'date', header: t('maintenance.date'), sort: 'maintenanceDate', className: 'tabular-nums', cell: (r) => formatDate(r.maintenanceDate) },
    {
      key: 'performer',
      header: t('maintenance.performer'),
      className: 'hidden lg:table-cell',
      cell: (r) => r.performedByUser?.fullName ?? r.performedByVendor ?? <span className="text-ink-3">{t('common.none')}</span>,
    },
    { key: 'result', header: t('maintenance.result'), cell: (r) => <ResultChip value={r.result} /> },
    {
      key: 'cost',
      header: t('maintenance.cost'),
      sort: 'actualCost',
      className: 'hidden sm:table-cell tabular-nums text-right',
      cell: (r) => formatAmount(r.actualCost) ?? <span className="text-ink-3">{t('common.none')}</span>,
    },
  ]

  return (
    <>
      <ListToolbar
        search={s.search}
        onSearch={(search) => set({ search })}
        placeholder={t('maintenance.search')}
        filtered={!!(s.search || s.assetId || s.performedByUser || s.vendorName || s.fromDate || s.toDate)}
        onClear={() => navigate({ search: { tab: 'records' } })}
      >
        {canWrite && (
          <span className="order-last">
            <span className="inline-flex gap-2">
              <ImportButton kind="records" />
              <NewButton onClick={() => setEditing('new')}>{t('recordForm.open')}</NewButton>
            </span>
          </span>
        )}
        {can('maintenance.export') && (
          <span className="order-last ml-auto">
            <ExportMenu
              prefix="maintenance_records"
              run={(format) =>
                api.records.exportList(
                  exportBody(format, s, {
                    assetId: s.assetId,
                    performedByUser: s.performedByUser,
                    vendorName: s.vendorName,
                    fromDate: s.fromDate,
                    toDate: s.toDate,
                  }),
                )
              }
            />
          </span>
        )}
        <FilterSelect label={t('maintenance.asset')} anyLabel={t('maintenance.anyAsset')} value={s.assetId} options={assets} onChange={(assetId) => set({ assetId })} />
        <FilterSelect label={t('maintenance.performer')} anyLabel={t('issues.anyone')} value={s.performedByUser} options={users} onChange={(performedByUser) => set({ performedByUser })} />
        <input
          key={s.vendorName}
          type="search"
          className="field w-40"
          aria-label={t('maintenance.vendorSearch')}
          placeholder={t('maintenance.vendorSearch')}
          defaultValue={s.vendorName}
          onKeyDown={(e) => {
            if (e.key === 'Enter') set({ vendorName: str(e.currentTarget.value) })
          }}
        />
        <DateRange from={s.fromDate} to={s.toDate} onChange={({ from, to }) => set({ fromDate: from, toDate: to })} />
      </ListToolbar>
      {editing === 'new' && <RecordForm assetId={s.assetId} onClose={() => setEditing(null)} />}
      {editing && editing !== 'new' && (
        <WithDetail item={editing} queryKey="records" fetch={(id) => api.records.get(id)} onClose={() => setEditing(null)}>
          {(r) => <RecordForm record={r} onClose={() => setEditing(null)} />}
        </WithDetail>
      )}
      {del.banner}
      {del.bar}
      <DataTable
        label={t('maintenance.records')}
        query={q}
        columns={columns}
        sort={s}
        onSort={(sort) => set(sort)}
        onPage={page}
        selection={del.selection}
        actions={(r) => (
          <>
            {canWrite && <EditRowButton label={t('recordForm.edit')} onClick={() => setEditing(r)} />}
            {del.row(r.id, r.title)}
          </>
        )}
        empty={<Empty title={t('maintenance.emptyRecords')} />}
        card={(r) => (
          <>
            <p className="flex items-start justify-between gap-2">
              <span className="min-w-0 font-medium">{r.title}</span>
              <ResultChip value={r.result} />
            </p>
            <p className="mt-1 text-xs text-ink-2">
              {r.asset?.assetTag && <span className="code mr-2">{r.asset.assetTag}</span>}
              {formatDate(r.maintenanceDate)}
            </p>
          </>
        )}
      />
    </>
  )
}

function AssetRef({ id, tag }: { id: string; tag?: string }) {
  if (!tag) return null
  return (
    <Link to="/assets/$id" params={{ id }} className="code font-bold hover:underline">
      {tag}
    </Link>
  )
}
