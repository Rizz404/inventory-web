import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ISSUE_STATUSES, PRIORITIES } from '@/api/enums'
import { api } from '@/api/resources'
import { SORT } from '@/api/sort'
import type { IssuePriority, IssueReport, IssueStatus } from '@/api/types'
import { requireRole, useCan, useUser } from '@/auth'
import { IssueStatusChip, PriorityChip } from '@/components/Chip'
import { DataTable, type Column } from '@/components/DataTable'
import { DateRange, FilterSelect, ListToolbar } from '@/components/ListToolbar'
import { ExportMenu } from '@/components/ExportMenu'
import { ImportButton } from '@/components/ImportButton'
import { InsightsLink } from '@/components/InsightsLink'
import { PageHeader } from '@/components/PageHeader'
import { NewButton } from '@/components/RowButtons'
import { IssueReportForm } from '@/features/issues/IssueReportForm'
import { Empty } from '@/components/QueryState'
import { formatDate } from '@/format'
import { day, exportBody, inclusiveEnd, parseList, pick, rfc3339, str, toQuery, type ListSearch } from '@/lib/list'
import { useFacetCounts, withCount } from '@/lib/facets'
import { useListDelete } from '@/lib/useListDelete'
import { useUserOptions } from '@/lib/options'

const PAGE_SIZE = 20

interface IssueSearch extends ListSearch {
  /** 'all' shows everyone's reports; absent means "reported by me" for Employees. */
  scope?: 'all' | 'mine'
  assetId?: string
  reportedBy?: string
  priority?: IssuePriority
  status?: IssueStatus
  issueType?: string
  dateFrom?: string
  dateTo?: string
}

export const Route = createFileRoute('/_app/issues')({
  beforeLoad: requireRole('issues.view'),
  validateSearch: (s: Record<string, unknown>): IssueSearch => ({
    ...parseList(s, SORT.issues),
    scope: pick(['all', 'mine'] as const, s.scope),
    assetId: str(s.assetId),
    reportedBy: str(s.reportedBy),
    priority: pick(PRIORITIES, s.priority),
    status: pick(ISSUE_STATUSES, s.status),
    issueType: str(s.issueType),
    dateFrom: day(s.dateFrom),
    dateTo: day(s.dateTo),
  }),
  component: IssuesPage,
})

function IssuesPage() {
  const { t } = useTranslation()
  const me = useUser()!
  const s = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const set = (patch: Partial<IssueSearch>) => navigate({ search: (prev) => ({ ...prev, page: undefined, ...patch }) })
  const isEmployee = me.role === 'Employee'
  // Employees default to their own reports (backend gap B1: the API returns everyone's).
  const mine = s.scope === 'mine' || (isEmployee && s.scope !== 'all')
  const reporters = useUserOptions()
  const can = useCan()
  const [reporting, setReporting] = useState(false)
  const del = useListDelete({
    resource: 'issues',
    enabled: can('issues.delete'),
    bulkDelete: (ids) => api.issues.bulkDelete(ids),
    remove: (id) => api.issues.remove(id),
  })

  const query = {
    ...toQuery(s, PAGE_SIZE),
    assetId: s.assetId,
    reportedBy: mine ? me.id : s.reportedBy,
    priority: s.priority,
    status: s.status,
    issueType: s.issueType,
    dateFrom: s.dateFrom,
    dateTo: inclusiveEnd(s.dateTo),
  }
  const { limit: _l, offset: _o, sortBy: _s, sortOrder: _so, ...countBase } = query
  const statusCount = useFacetCounts('issues', 'status', ISSUE_STATUSES, countBase, (c) => api.issues.count(c))
  const priorityCount = useFacetCounts('issues', 'priority', PRIORITIES, countBase, (c) => api.issues.count(c))
  const q = useQuery({
    queryKey: ['issues', 'list', query],
    queryFn: () => api.issues.list(query),
    placeholderData: keepPreviousData,
  })

  const columns: Column<IssueReport>[] = [
    {
      key: 'issue',
      header: t('issues.issue'),
      className: 'max-w-96',
      cell: (i) => (
        <>
          <Link to="/issues/$id" params={{ id: i.id }} className="block truncate font-medium hover:underline">
            {i.title}
          </Link>
          <span className="block truncate text-xs text-ink-2">{i.issueType}</span>
        </>
      ),
    },
    {
      key: 'asset',
      header: t('issues.asset'),
      className: 'hidden md:table-cell',
      cell: (i) =>
        i.asset ? (
          <Link to="/assets/$id" params={{ id: i.assetId }} className="code font-bold hover:underline">
            {i.asset.assetTag}
          </Link>
        ) : null,
    },
    { key: 'priority', header: t('issues.priority'), sort: 'priority', cell: (i) => <PriorityChip value={i.priority} /> },
    { key: 'status', header: t('issues.status'), sort: 'status', cell: (i) => <IssueStatusChip value={i.status} /> },
    {
      key: 'reporter',
      header: t('issues.reportedBy'),
      className: 'hidden lg:table-cell',
      cell: (i) => i.reportedBy?.fullName,
    },
    {
      key: 'date',
      header: t('issues.reportedDate'),
      sort: 'reportedDate',
      className: 'hidden sm:table-cell tabular-nums',
      cell: (i) => formatDate(i.reportedDate),
    },
  ]

  const filtered = !!(s.search || s.assetId || s.reportedBy || s.priority || s.status || s.issueType || s.dateFrom || s.dateTo || s.scope)

  return (
    <>
      <PageHeader
        title={t('nav.issues')}
        actions={
          <>
          {can('issues.triage') && <InsightsLink resource="issues" />}
          {can('issues.import') && <ImportButton kind="issues" />}
          {can('issues.create') && <NewButton onClick={() => setReporting(true)}>{t('issueForm.open')}</NewButton>}
          {can('issues.export') && (
            <ExportMenu
              prefix="issue_reports"
              run={(format) =>
                api.issues.exportList(
                  exportBody(format, s, {
                    assetId: query.assetId,
                    reportedBy: query.reportedBy,
                    priority: query.priority,
                    status: query.status,
                    issueType: query.issueType,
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
      {reporting && <IssueReportForm onClose={() => setReporting(false)} />}
      <ListToolbar
        search={s.search}
        onSearch={(search) => set({ search })}
        placeholder={t('issues.search')}
        filtered={filtered}
        onClear={() => navigate({ search: {} })}
      >
        <FilterSelect
          label={t('issues.scope')}
          anyLabel={isEmployee ? t('issues.mine') : t('issues.everyone')}
          value={isEmployee ? (s.scope === 'all' ? 'all' : undefined) : s.scope === 'mine' ? 'mine' : undefined}
          options={[isEmployee ? { value: 'all', label: t('issues.everyone') } : { value: 'mine', label: t('issues.mine') }]}
          onChange={(v) => set({ scope: v as IssueSearch['scope'], reportedBy: undefined })}
        />
        <FilterSelect
          label={t('issues.status')}
          anyLabel={t('issues.anyStatus')}
          value={s.status}
          options={ISSUE_STATUSES.map((v) => ({ value: v, label: withCount(t(`issueStatus.${v}`), statusCount(v)) }))}
          onChange={(status) => set({ status })}
        />
        <FilterSelect
          label={t('issues.priority')}
          anyLabel={t('issues.anyPriority')}
          value={s.priority}
          options={PRIORITIES.map((v) => ({ value: v, label: withCount(t(`priority.${v}`), priorityCount(v)) }))}
          onChange={(priority) => set({ priority })}
        />
        {!mine && (
          <FilterSelect
            label={t('issues.reportedBy')}
            anyLabel={t('issues.anyone')}
            value={s.reportedBy}
            options={reporters}
            onChange={(reportedBy) => set({ reportedBy })}
          />
        )}
        <DateRange from={s.dateFrom} to={s.dateTo} onChange={({ from, to }) => set({ dateFrom: from, dateTo: to })} />
      </ListToolbar>
      {del.banner}
      {del.bar}
      <DataTable
        label={t('nav.issues')}
        query={q}
        columns={columns}
        sort={s}
        onSort={(sort) => set(sort)}
        onPage={(page) => navigate({ search: (prev) => ({ ...prev, page: page > 1 ? page : undefined }) })}
        selection={del.selection}
        actions={(i) => del.row(i.id, i.title)}
        empty={<Empty title={mine && !filtered ? t('issues.emptyMine') : t('issues.empty')} />}
        card={(i) => (
          <>
            <p className="flex items-start justify-between gap-2">
              <Link to="/issues/$id" params={{ id: i.id }} className="min-w-0 font-medium hover:underline">
                {i.title}
              </Link>
              <PriorityChip value={i.priority} />
            </p>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-2">
              <IssueStatusChip value={i.status} />
              {i.asset && <span className="code">{i.asset.assetTag}</span>}
              <span>{formatDate(i.reportedDate)}</span>
            </p>
          </>
        )}
      />
    </>
  )
}
