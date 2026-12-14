import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '@/api/resources'
import type { User } from '@/api/types'
import { requireRole, useCan } from '@/auth'
import { Avatar } from '@/components/AppShell'
import { AssetTable } from '@/components/AssetTable'
import { ActiveChip, IssueStatusChip, PriorityChip, RoleChip, ScanResultChip } from '@/components/Chip'
import { CursorList } from '@/components/CursorList'
import { Pagination } from '@/components/Pagination'
import { Empty, ErrorPanel, Loading, Skeleton } from '@/components/QueryState'
import { Tabs } from '@/components/Tabs'
import { Waybill } from '@/components/Waybill'
import { formatDate, formatDateTime } from '@/format'
import { pick } from '@/lib/list'

const TABS = ['assets', 'issues', 'movements', 'scans'] as const
type Tab = (typeof TABS)[number]

export const Route = createFileRoute('/_app/users_/$id')({
  beforeLoad: requireRole('users.view'),
  validateSearch: (s: Record<string, unknown>): { tab?: Tab } => ({ tab: pick(TABS, s.tab) }),
  component: UserDetail,
})

function UserDetail() {
  const { id } = Route.useParams()
  const { t } = useTranslation()
  const q = useQuery({ queryKey: ['users', 'detail', id], queryFn: () => api.users.get(id) })
  return (
    <>
      <Link to="/users" className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink-2 hover:text-ink">
        <ArrowLeft size={15} aria-hidden />
        {t('userDetail.back')}
      </Link>
      {q.isPending ? <Loading /> : q.isError ? <ErrorPanel error={q.error} onRetry={() => q.refetch()} /> : <UserBody user={q.data.data} />}
    </>
  )
}

/** USR-6: profile summary plus activity tied back to the person, reusing the list endpoints. */
function UserBody({ user: u }: { user: User }) {
  const { t } = useTranslation()
  const can = useCan()
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const tab = search.tab ?? 'assets'
  // fcmToken is never rendered; contact fields only for roles allowed to see them (gap B2).
  const contact = can('users.contact')

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center gap-4">
        <Avatar user={u} size={56} />
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold">{u.fullName}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-ink-2">
            <RoleChip value={u.role} />
            <ActiveChip value={u.isActive} />
            <span>@{u.name}</span>
            {u.employeeId && <span className="code">{u.employeeId}</span>}
          </p>
        </div>
      </header>
      <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-4">
        {contact && <Info label={t('users.email')}>{u.email}</Info>}
        {contact && <Info label={t('users.phone')}>{u.phoneNumber}</Info>}
        <Info label={t('users.lastLogin')}>{formatDate(u.lastLogin) ?? t('users.never')}</Info>
        <Info label={t('profile.memberSince')}>{formatDate(u.createdAt)}</Info>
      </dl>

      <div>
        <Tabs
          id="user-tabs"
          label={t('userDetail.activity')}
          value={tab}
          options={TABS.map((v) => ({ value: v, label: t(`userDetail.${v}`) }))}
          onChange={(next) => navigate({ search: { tab: next === 'assets' ? undefined : next }, replace: true })}
        />
        <div role="tabpanel" tabIndex={0} id="user-tabs-panel" aria-labelledby={`user-tabs-${tab}`}>
          {tab === 'assets' && <HeldAssets userId={u.id} />}
          {tab === 'issues' && <ReportedIssues userId={u.id} />}
          {tab === 'movements' && <Movements userId={u.id} />}
          {tab === 'scans' && <UserScans userId={u.id} />}
        </div>
      </div>
    </div>
  )
}

function Info({ label, children }: { label: string; children: ReactNode }) {
  const { t } = useTranslation()
  return (
    <div className="min-w-0">
      <dt className="text-ink-2">{label}</dt>
      <dd className="truncate">{children || <span className="text-ink-3">{t('common.none')}</span>}</dd>
    </div>
  )
}

function HeldAssets({ userId }: { userId: string }) {
  const [page, setPage] = useState(1)
  return <AssetTable filters={{ assignedTo: userId }} page={page} onPage={setPage} />
}

function ReportedIssues({ userId }: { userId: string }) {
  const { t } = useTranslation()
  const [page, setPage] = useState(1)
  const query = { reportedBy: userId, limit: 20, offset: (page - 1) * 20 }
  const q = useQuery({ queryKey: ['issues', 'list', query], queryFn: () => api.issues.list(query), placeholderData: keepPreviousData })
  if (q.isPending) return <Skeleton rows={4} />
  if (q.isError) return <ErrorPanel error={q.error} onRetry={() => q.refetch()} />
  const rows = q.data.data ?? []
  return (
    <div className="space-y-3">
      <div className="panel px-4">
        {rows.length === 0 ? (
          <Empty title={t('userDetail.noIssues')} />
        ) : (
          <ul className="divide-y divide-rule">
            {rows.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <span className="min-w-0">
                  <Link to="/issues/$id" params={{ id: i.id }} className="block font-medium hover:underline">
                    {i.title}
                  </Link>
                  <span className="text-sm text-ink-2">
                    {i.asset?.assetTag && <span className="code mr-2">{i.asset.assetTag}</span>}
                    {formatDate(i.reportedDate)}
                  </span>
                </span>
                <span className="flex gap-1.5">
                  <PriorityChip value={i.priority} />
                  <IssueStatusChip value={i.status} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Pagination info={q.data.pagination} onPage={setPage} />
    </div>
  )
}

function Movements({ userId }: { userId: string }) {
  const { t } = useTranslation()
  const [dir, setDir] = useState<'movedBy' | 'toUserId'>('toUserId')
  const [page, setPage] = useState(1)
  const query = { [dir]: userId, limit: 20, offset: (page - 1) * 20, sortBy: 'movementDate', sortOrder: 'desc' as const }
  const q = useQuery({ queryKey: ['movements', 'list', query], queryFn: () => api.movements.list(query), placeholderData: keepPreviousData })
  return (
    <div className="space-y-3">
      <div role="radiogroup" aria-label={t('userDetail.movements')} className="flex flex-wrap gap-4 text-sm">
        {(['toUserId', 'movedBy'] as const).map((d) => (
          <label key={d} className="flex items-center gap-2">
            <input
              type="radio"
              className="accent-ink"
              checked={dir === d}
              onChange={() => {
                setDir(d)
                setPage(1)
              }}
            />
            {t(d === 'toUserId' ? 'userDetail.receivedBy' : 'userDetail.movedByUser')}
          </label>
        ))}
      </div>
      {q.isPending ? (
        <Skeleton rows={4} />
      ) : q.isError ? (
        <ErrorPanel error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <>
          <div className="panel px-4">
            {!q.data.data?.length ? (
              <Empty title={t('movements.empty')} />
            ) : (
              <ul className="divide-y divide-rule">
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
                  />
                ))}
              </ul>
            )}
          </div>
          <Pagination info={q.data.pagination} onPage={setPage} />
        </>
      )}
    </div>
  )
}

const SCAN_PAGE = 20

function UserScans({ userId }: { userId: string }) {
  const { t } = useTranslation()
  // By-user scan logs carry no pagination metadata (gap B9): keep loading while pages come back full.
  const q = useInfiniteQuery({
    queryKey: ['scanLogs', 'user', userId],
    queryFn: async ({ pageParam }) => {
      const r = await api.scanLogs.byUser(userId, { limit: SCAN_PAGE, offset: pageParam, sortBy: 'scanTimestamp', sortOrder: 'desc' })
      const data = r.data ?? []
      return { data, next: data.length === SCAN_PAGE ? pageParam + SCAN_PAGE : undefined }
    },
    initialPageParam: 0,
    getNextPageParam: (last) => last.next as number | undefined,
  })
  return (
    <CursorList
      label={t('userDetail.scans')}
      query={q}
      empty={<Empty title={t('userDetail.noScans')} />}
      item={(l) => (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
          <span className="min-w-0">
            {l.assetId ? (
              <Link to="/assets/$id" params={{ id: l.assetId }} className="code font-bold hover:underline">
                {l.scannedValue}
              </Link>
            ) : (
              <span className="code">{l.scannedValue}</span>
            )}
            <span className="block text-xs text-ink-2">
              {formatDateTime(l.scanTimestamp)} · {t(`scanMethod.${l.scanMethod}`)}
            </span>
          </span>
          <ScanResultChip value={l.scanResult} />
        </div>
      )}
    />
  )
}
