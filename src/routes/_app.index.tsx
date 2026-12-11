import { useQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { CalendarClock, ShieldAlert, TriangleAlert } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '@/api/resources'
import type { IssuePriority, User } from '@/api/types'
import { useUser } from '@/auth'
import { AssetTable } from '@/components/AssetTable'
import { PriorityChip, StickerChip } from '@/components/Chip'
import { PageHeader } from '@/components/PageHeader'
import { ErrorPanel, Loading } from '@/components/QueryState'
import { Waybill } from '@/components/Waybill'
import { formatDate, formatNumber, warrantyState } from '@/format'

export const Route = createFileRoute('/_app/')({
  component: Dashboard,
})

// Statistics shapes from inventory-api domain/*Statistics*Response (only the fields used here).
interface AssetStats {
  total: { count: number }
  byStatus: { active: number; maintenance: number; disposed: number; lost: number }
  byAssignment: { assigned: number; unassigned: number }
}
interface IssueStats {
  byStatus: { open: number; inProgress: number }
  summary: { criticalUnresolvedCount: number }
}
interface ScheduleStats {
  overdueSchedule: {
    id: string
    assetId: string
    assetName: string
    assetTag: string
    title: string
    nextScheduledDate: string
    daysOverdue: number
  }[]
}
interface MovementStats {
  recentMovements: {
    id: string
    assetTag: string
    assetName: string
    fromLocation: string | null
    toLocation: string | null
    fromUser: string | null
    toUser: string | null
    movedBy: string
    movementDate: string
  }[]
}

function Dashboard() {
  const user = useUser()!
  const { t } = useTranslation()
  return (
    <>
      <PageHeader title={t(user.role === 'Employee' ? 'nav.myAssets' : 'nav.dashboard')} />
      {user.role === 'Employee' ? <EmployeeView user={user} /> : <OpsView />}
    </>
  )
}

function EmployeeView({ user }: { user: User }) {
  // Employees see what they hold; the full dashboard is operations data.
  const [page, setPage] = useState(1)
  return <AssetTable filters={{ assignedTo: user.id }} page={page} onPage={setPage} />
}

function OpsView() {
  const { t } = useTranslation()
  const assets = useQuery({ queryKey: ['stats', 'assets'], queryFn: () => api.assets.statistics<AssetStats>() })
  const issues = useQuery({ queryKey: ['stats', 'issues'], queryFn: () => api.issues.statistics<IssueStats>() })
  // shortcut: no warranty-expiring endpoint, so the 100 soonest warranties are filtered client-side; add a backend filter past ~100 assets.
  const warranty = useQuery({
    queryKey: ['assets', 'warranty-soon'],
    queryFn: () => api.assets.list({ sortBy: 'warrantyEnd', sortOrder: 'asc', limit: 100, status: 'Active' }),
    select: (r) => r.data.filter((a) => warrantyState(a.warrantyEnd) === 'expiring'),
  })

  const err = assets.error ?? issues.error
  if (err) return <ErrorPanel error={err} onRetry={() => (assets.refetch(), issues.refetch())} />
  if (!assets.data || !issues.data) return <Loading />

  const a = assets.data.data
  const i = issues.data.data
  const openIssues = i.byStatus.open + i.byStatus.inProgress
  const expiring = warranty.data?.length ?? 0

  return (
    <div className="space-y-8">
      <section aria-label={t('dashboard.summary')}>
        <dl className="panel grid grid-cols-2 divide-rule [&>*]:border-rule max-lg:[&>*:nth-child(n+3)]:border-t lg:grid-cols-4 lg:divide-x [&>*:nth-child(even)]:border-l lg:[&>*:nth-child(even)]:border-l-0">
          <Tile label={t('dashboard.totalAssets')} value={a.total.count} hint={t('dashboard.assignedSplit', a.byAssignment)} to="/assets" />
          <Tile
            label={t('dashboard.inMaintenance')}
            value={a.byStatus.maintenance}
            hint={t('dashboard.lostSplit', a.byStatus)}
            to="/assets"
            search={{ status: 'Maintenance' }}
          />
          <Tile
            label={t('dashboard.warrantySoon')}
            value={expiring}
            sticker={expiring > 0 ? t('dashboard.sticker') : undefined}
            hint={t('dashboard.warrantyHint')}
          />
          <Tile
            label={t('dashboard.openIssues')}
            value={openIssues}
            sticker={i.summary.criticalUnresolvedCount > 0 ? t('dashboard.sticker') : undefined}
            hint={t('dashboard.criticalHint', { count: i.summary.criticalUnresolvedCount })}
            to="/issues"
          />
        </dl>
      </section>

      <div className="grid gap-8 xl:grid-cols-2">
        <NeedsAttention expiring={warranty.data ?? []} />
        <RecentMovements />
      </div>
    </div>
  )
}

function Tile({
  label,
  value,
  hint,
  sticker,
  to,
  search,
}: {
  label: string
  value: number
  hint: string
  sticker?: string
  to?: '/assets' | '/issues'
  search?: Record<string, string>
}) {
  const body = (
    <>
      <dt className="flex items-center justify-between gap-2 text-sm text-ink-2">
        {label}
        {sticker && <StickerChip>{sticker}</StickerChip>}
      </dt>
      <dd className="mt-2 text-3xl font-semibold tracking-tight tabular-nums">{formatNumber(value)}</dd>
      <dd className="mt-1 text-sm text-ink-2">{hint}</dd>
    </>
  )
  return to ? (
    <Link to={to} search={search} className="block p-4 hover:bg-paper sm:p-5">
      {body}
    </Link>
  ) : (
    <div className="p-4 sm:p-5">{body}</div>
  )
}

const PRIORITY_RANK: Record<IssuePriority, number> = { Critical: 0, High: 1, Medium: 2, Low: 3 }

function NeedsAttention({ expiring }: { expiring: { id: string; assetTag: string; assetName: string; warrantyEnd: string | null }[] }) {
  const { t } = useTranslation()
  const schedules = useQuery({
    queryKey: ['stats', 'schedules'],
    queryFn: () => api.schedules.statistics<ScheduleStats>(),
  })
  const issues = useQuery({
    queryKey: ['issues', 'open'],
    queryFn: () => api.issues.list({ status: 'Open', limit: 20 }),
    select: (r) => [...r.data].sort((x, y) => PRIORITY_RANK[x.priority] - PRIORITY_RANK[y.priority]).slice(0, 5),
  })

  const overdue = dedupe(schedules.data?.data.overdueSchedule ?? []).slice(0, 5)
  const loading = schedules.isPending || issues.isPending
  const empty = !loading && overdue.length + expiring.length + (issues.data?.length ?? 0) === 0

  return (
    <Section title={t('dashboard.needsAttention')}>
      {loading ? (
        <Loading className="px-0" />
      ) : empty ? (
        <p className="py-6 text-ink-2">{t('dashboard.allClear')}</p>
      ) : (
        <ul className="divide-y divide-rule">
          {overdue.map((s) => (
            <Item key={`m-${s.id}`} icon={<CalendarClock size={17} />} assetId={s.assetId} tag={s.assetTag} title={s.title}>
              <span className="font-semibold text-sticker-ink">{t('dashboard.daysOverdue', { count: s.daysOverdue })}</span>
            </Item>
          ))}
          {expiring.map((a) => (
            <Item key={`w-${a.id}`} icon={<ShieldAlert size={17} />} assetId={a.id} tag={a.assetTag} title={a.assetName}>
              <span className="text-sticker-ink">{formatDate(a.warrantyEnd)}</span>
            </Item>
          ))}
          {issues.data?.map((i) => (
            <Item key={`i-${i.id}`} icon={<TriangleAlert size={17} />} assetId={i.assetId} tag={i.asset?.assetTag} title={i.title}>
              <PriorityChip value={i.priority} />
            </Item>
          ))}
        </ul>
      )}
    </Section>
  )
}

/** The statistics endpoint can repeat a schedule (one row per missed occurrence); keep the first. */
function dedupe<T extends { id: string }>(rows: T[]) {
  const seen = new Set<string>()
  return rows.filter((r) => !seen.has(r.id) && seen.add(r.id))
}

function Item({ icon, assetId, tag, title, children }: { icon: ReactNode; assetId: string; tag?: string; title: string; children: ReactNode }) {
  return (
    <li className="flex items-center gap-3 py-3">
      <span className="shrink-0 text-ink-2" aria-hidden>
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        {tag && (
          <Link to="/assets/$id" params={{ id: assetId }} className="code block font-bold hover:underline">
            {tag}
          </Link>
        )}
        <span className="block truncate text-sm">{title}</span>
      </span>
      <span className="shrink-0 text-sm">{children}</span>
    </li>
  )
}

function RecentMovements() {
  const { t } = useTranslation()
  const q = useQuery({ queryKey: ['stats', 'movements'], queryFn: () => api.movements.statistics<MovementStats>() })
  const rows = q.data?.data.recentMovements ?? []
  return (
    <Section title={t('dashboard.recentMovements')} more={rows.length > 0 ? '/movements' : undefined}>
      {q.isPending ? (
        <Loading className="px-0" />
      ) : q.isError ? (
        <div className="py-4">
          <ErrorPanel error={q.error} onRetry={() => q.refetch()} />
        </div>
      ) : rows.length === 0 ? (
        <p className="py-6 text-ink-2">{t('dashboard.noMovements')}</p>
      ) : (
        <ul className="divide-y divide-rule">
          {rows.slice(0, 6).map((m) => (
            <Waybill
              key={m.id}
              tag={m.assetTag}
              name={m.assetName}
              from={{ location: m.fromLocation, person: m.fromUser }}
              to={{ location: m.toLocation, person: m.toUser }}
              date={m.movementDate}
              by={m.movedBy}
            />
          ))}
        </ul>
      )}
    </Section>
  )
}

function Section({ title, more, children }: { title: string; more?: '/movements'; children: ReactNode }) {
  const { t } = useTranslation()
  return (
    <section>
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <h2 className="font-semibold">{title}</h2>
        {more && (
          <Link to={more} className="text-sm text-ink-2 underline hover:text-ink">
            {t('dashboard.viewAll')}
          </Link>
        )}
      </div>
      <div className="panel px-4">{children}</div>
    </section>
  )
}
