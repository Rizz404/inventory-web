import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { MapPin } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { SCAN_METHODS, SCAN_RESULTS } from '@/api/enums'
import { api } from '@/api/resources'
import { SORT } from '@/api/sort'
import type { ScanLog, ScanMethod, ScanResult } from '@/api/types'
import { requireRole, useCan } from '@/auth'
import { ScanResultChip } from '@/components/Chip'
import { DataTable, type Column } from '@/components/DataTable'
import { DateRange, FilterSelect, ListToolbar } from '@/components/ListToolbar'
import { ExportMenu } from '@/components/ExportMenu'
import { InsightsLink } from '@/components/InsightsLink'
import { PageHeader } from '@/components/PageHeader'
import { Empty } from '@/components/QueryState'
import { formatDateTime } from '@/format'
import { bool, day, exportBody, inclusiveEnd, parseList, pick, rfc3339, str, toQuery, type ListSearch } from '@/lib/list'
import { useListDelete } from '@/lib/useListDelete'
import { useUserOptions } from '@/lib/options'

const PAGE_SIZE = 20

interface ScanLogSearch extends ListSearch {
  scanMethod?: ScanMethod
  scanResult?: ScanResult
  scannedBy?: string
  assetId?: string
  dateFrom?: string
  dateTo?: string
  hasCoordinates?: boolean
}

export const Route = createFileRoute('/_app/scan-logs')({
  beforeLoad: requireRole('scanLogs.view'),
  validateSearch: (s: Record<string, unknown>): ScanLogSearch => ({
    ...parseList(s, SORT.scanLogs),
    scanMethod: pick(SCAN_METHODS, s.scanMethod),
    scanResult: pick(SCAN_RESULTS, s.scanResult),
    scannedBy: str(s.scannedBy),
    assetId: str(s.assetId),
    dateFrom: day(s.dateFrom),
    dateTo: day(s.dateTo),
    hasCoordinates: bool(s.hasCoordinates),
  }),
  component: ScanLogsPage,
})

function ScanLogsPage() {
  const { t } = useTranslation()
  const s = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const set = (patch: Partial<ScanLogSearch>) => navigate({ search: (prev) => ({ ...prev, page: undefined, ...patch }) })
  const users = useUserOptions()
  const can = useCan()
  const del = useListDelete({
    resource: 'scanLogs',
    enabled: can('scanLogs.delete'),
    bulkDelete: (ids) => api.scanLogs.bulkDelete(ids),
    remove: (id) => api.scanLogs.remove(id),
  })
  // Scan logs carry only the scanner id; resolve names from the user options already loaded.
  const nameOf = (id: string) => users.find((u) => u.value === id)?.label ?? id.slice(-6)

  const query = {
    ...toQuery(s, PAGE_SIZE),
    scanMethod: s.scanMethod,
    scanResult: s.scanResult,
    scannedBy: s.scannedBy,
    assetId: s.assetId,
    dateFrom: s.dateFrom,
    dateTo: inclusiveEnd(s.dateTo),
    hasCoordinates: s.hasCoordinates,
  }
  const q = useQuery({
    queryKey: ['scanLogs', 'list', query],
    queryFn: () => api.scanLogs.list(query),
    placeholderData: keepPreviousData,
  })

  const columns: Column<ScanLog>[] = [
    {
      key: 'value',
      header: t('scanLogs.value'),
      sort: 'scannedValue',
      cell: (l) =>
        l.assetId ? (
          <Link to="/assets/$id" params={{ id: l.assetId }} className="code font-bold hover:underline">
            {l.scannedValue}
          </Link>
        ) : (
          <span className="code">{l.scannedValue}</span>
        ),
    },
    { key: 'result', header: t('scanLogs.result'), sort: 'scanResult', cell: (l) => <ScanResultChip value={l.scanResult} /> },
    { key: 'method', header: t('scanLogs.method'), sort: 'scanMethod', className: 'hidden sm:table-cell', cell: (l) => t(`scanMethod.${l.scanMethod}`) },
    { key: 'scanner', header: t('scanLogs.scanner'), className: 'hidden md:table-cell', cell: (l) => nameOf(l.scannedById) },
    {
      key: 'gps',
      header: t('scanLogs.location'),
      className: 'hidden lg:table-cell',
      cell: (l) =>
        l.scanLocationLat != null && l.scanLocationLng != null ? (
          <span className="code inline-flex items-center gap-1 text-xs">
            <MapPin size={12} aria-hidden />
            {l.scanLocationLat.toFixed(4)}, {l.scanLocationLng.toFixed(4)}
          </span>
        ) : (
          <span className="text-ink-3">{t('common.none')}</span>
        ),
    },
    { key: 'time', header: t('scanLogs.time'), sort: 'scanTimestamp', className: 'tabular-nums', cell: (l) => formatDateTime(l.scanTimestamp) },
  ]

  return (
    <>
      <PageHeader
        title={t('nav.scanLogs')}
        actions={
          <>
          <InsightsLink resource="scan-logs" />
          {can('scanLogs.export') && (
            <ExportMenu
              prefix="scan_logs"
              run={(format) =>
                api.scanLogs.exportList(
                  exportBody(format, s, {
                    scanMethod: s.scanMethod,
                    scanResult: s.scanResult,
                    scannedBy: s.scannedBy,
                    assetId: s.assetId,
                    dateFrom: rfc3339(query.dateFrom),
                    dateTo: rfc3339(query.dateTo),
                    hasCoordinates: s.hasCoordinates,
                  }),
                )
              }
            />
          )}
          </>
        }
      />
      <ListToolbar
        search={s.search}
        onSearch={(search) => set({ search })}
        placeholder={t('scanLogs.search')}
        filtered={!!(s.search || s.scanMethod || s.scanResult || s.scannedBy || s.assetId || s.dateFrom || s.dateTo || s.hasCoordinates !== undefined)}
        onClear={() => navigate({ search: {} })}
      >
        <FilterSelect
          label={t('scanLogs.result')}
          anyLabel={t('scanLogs.anyResult')}
          value={s.scanResult}
          options={SCAN_RESULTS.map((v) => ({ value: v, label: t(`scanResult.${v}`) }))}
          onChange={(scanResult) => set({ scanResult })}
        />
        <FilterSelect
          label={t('scanLogs.method')}
          anyLabel={t('scanLogs.anyMethod')}
          value={s.scanMethod}
          options={SCAN_METHODS.map((v) => ({ value: v, label: t(`scanMethod.${v}`) }))}
          onChange={(scanMethod) => set({ scanMethod })}
        />
        <FilterSelect label={t('scanLogs.scanner')} anyLabel={t('scanLogs.anyScanner')} value={s.scannedBy} options={users} onChange={(scannedBy) => set({ scannedBy })} />
        <FilterSelect
          label={t('scanLogs.location')}
          anyLabel={t('scanLogs.anyGps')}
          value={s.hasCoordinates === undefined ? undefined : String(s.hasCoordinates)}
          options={[
            { value: 'true', label: t('scanLogs.withGps') },
            { value: 'false', label: t('scanLogs.withoutGps') },
          ]}
          onChange={(v) => set({ hasCoordinates: bool(v) })}
        />
        <DateRange from={s.dateFrom} to={s.dateTo} onChange={({ from, to }) => set({ dateFrom: from, dateTo: to })} />
      </ListToolbar>
      {del.banner}
      {del.bar}
      <DataTable
        label={t('nav.scanLogs')}
        query={q}
        columns={columns}
        sort={s}
        onSort={(sort) => set(sort)}
        onPage={(page) => navigate({ search: (prev) => ({ ...prev, page: page > 1 ? page : undefined }) })}
        selection={del.selection}
        actions={(l) => del.row(l.id, l.scannedValue)}
        empty={<Empty title={t('scanLogs.empty')} />}
        card={(l) => (
          <>
            <p className="flex items-center justify-between gap-2">
              <span className="code truncate font-bold">{l.scannedValue}</span>
              <ScanResultChip value={l.scanResult} />
            </p>
            <p className="mt-1 text-xs text-ink-2">
              {t(`scanMethod.${l.scanMethod}`)} · {formatDateTime(l.scanTimestamp)}
            </p>
          </>
        )}
      />
    </>
  )
}
