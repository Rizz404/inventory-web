import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '@/api/resources'
import { BreakdownBar, Donut, TrendChart } from '@/components/charts/Charts'
import { ErrorPanel, Skeleton } from '@/components/QueryState'
import { StatRow, StatTile } from '@/components/StatTile'
import { formatAmount, formatNumber } from '@/format'

function Stats<T>({ query, children }: { query: { isPending: boolean; isError: boolean; error: Error | null; refetch: () => unknown; data?: T }; children: (d: T) => ReactNode }) {
  if (query.isPending) return <Skeleton rows={6} />
  if (query.isError) return <ErrorPanel error={query.error!} onRetry={() => query.refetch()} />
  return <div className="space-y-6">{children(query.data as T)}</div>
}

const Grid = ({ children }: { children: ReactNode }) => <div className="grid gap-6 xl:grid-cols-2">{children}</div>
const pct = (n: number) => `${formatNumber(Math.round(n))}%`

export function AssetInsights() {
  const { t } = useTranslation()
  const q = useQuery({ queryKey: ['stats', 'assets'], queryFn: () => api.assets.statistics(), select: (r) => r.data })
  return (
    <Stats query={q}>
      {(d) => (
        <>
          <StatRow label={t('insights.summary')}>
            <StatTile label={t('dashboard.totalAssets')} value={d.total.count} link={{ to: '/assets' }} />
            <StatTile label={t('insights.totalValue')} value={formatAmount(d.valueStatistics.totalValue) ?? '0'} hint={t('insights.withValue', { count: d.valueStatistics.assetsWithValue })} />
            <StatTile label={t('insights.assigned')} value={d.byAssignment.assigned} hint={pct(d.summary.assignedAssetsPercentage)} />
            <StatTile label={t('insights.withMatrix')} value={d.summary.assetsWithDataMatrix} hint={pct(d.summary.dataMatrixPercentage)} />
          </StatRow>
          <Grid>
            <Donut
              title={t('assets.status')}
              data={(['active', 'maintenance', 'disposed', 'lost'] as const).map((k, i) => ({ label: t(`assetStatus.${(['Active', 'Maintenance', 'Disposed', 'Lost'] as const)[i]}`), value: d.byStatus[k] }))}
            />
            <Donut
              title={t('assets.condition')}
              data={(['good', 'fair', 'poor', 'damaged'] as const).map((k, i) => ({ label: t(`condition.${(['Good', 'Fair', 'Poor', 'Damaged'] as const)[i]}`), value: d.byCondition[k] }))}
            />
            <BreakdownBar title={t('insights.byCategory')} data={(d.byCategory ?? []).map((c) => ({ label: c.categoryName, value: c.assetCount }))} />
            <BreakdownBar title={t('insights.byLocation')} data={(d.byLocation ?? []).map((l) => ({ label: l.locationName, value: l.assetCount }))} />
            <Donut
              title={t('insights.warranty')}
              data={[
                { label: t('insights.warrantyActive'), value: d.warrantyStatistics.activeWarranties },
                { label: t('insights.warrantyExpired'), value: d.warrantyStatistics.expiredWarranties },
                { label: t('insights.warrantyNone'), value: d.warrantyStatistics.noWarrantyInfo },
              ]}
            />
            <TrendChart title={t('insights.created')} data={d.creationTrends} />
          </Grid>
        </>
      )}
    </Stats>
  )
}

export function UserInsights() {
  const { t } = useTranslation()
  const q = useQuery({ queryKey: ['stats', 'users'], queryFn: () => api.users.statistics(), select: (r) => r.data })
  return (
    <Stats query={q}>
      {(d) => (
        <>
          <StatRow label={t('insights.summary')}>
            <StatTile label={t('insights.users')} value={d.total.count} link={{ to: '/users' }} />
            <StatTile label={t('users.active')} value={d.byStatus.active} hint={pct(d.summary.activeUsersPercentage)} link={{ to: '/users', search: { isActive: true } }} />
            <StatTile label={t('users.inactive')} value={d.byStatus.inactive} link={{ to: '/users', search: { isActive: false } }} />
          </StatRow>
          <Grid>
            <Donut
              title={t('users.role')}
              data={[
                { label: t('role.Admin'), value: d.byRole.admin },
                { label: t('role.Staff'), value: d.byRole.staff },
                { label: t('role.Employee'), value: d.byRole.employee },
              ]}
            />
            <TrendChart title={t('insights.registrations')} data={d.registrationTrends} />
          </Grid>
        </>
      )}
    </Stats>
  )
}

export function CategoryInsights() {
  const { t } = useTranslation()
  const q = useQuery({ queryKey: ['stats', 'categories'], queryFn: () => api.categories.statistics(), select: (r) => r.data })
  return (
    <Stats query={q}>
      {(d) => (
        <>
          <StatRow label={t('insights.summary')}>
            <StatTile label={t('nav.categories')} value={d.total.count} link={{ to: '/categories' }} />
            <StatTile label={t('categories.topLevel')} value={d.byHierarchy.topLevel} link={{ to: '/categories', search: { hasParent: false } }} />
            <StatTile label={t('categories.subLevel')} value={d.byHierarchy.withParent} link={{ to: '/categories', search: { hasParent: true } }} />
            <StatTile label={t('insights.depth')} value={d.summary.maxDepthLevel} />
          </StatRow>
          <Grid>
            <Donut
              title={t('insights.hierarchy')}
              data={[
                { label: t('insights.withChildren'), value: d.byHierarchy.withChildren },
                { label: t('categories.subLevel'), value: d.byHierarchy.withParent },
                { label: t('insights.leafTop'), value: Math.max(0, d.byHierarchy.topLevel - d.byHierarchy.withChildren) },
              ]}
            />
            <TrendChart title={t('insights.created')} data={d.creationTrends} />
          </Grid>
        </>
      )}
    </Stats>
  )
}

export function LocationInsights() {
  const { t } = useTranslation()
  const q = useQuery({ queryKey: ['stats', 'locations'], queryFn: () => api.locations.statistics(), select: (r) => r.data })
  return (
    <Stats query={q}>
      {(d) => (
        <>
          <StatRow label={t('insights.summary')}>
            <StatTile label={t('nav.locations')} value={d.total.count} link={{ to: '/locations' }} />
            <StatTile label={t('insights.buildings')} value={d.summary.totalBuildings} />
            <StatTile label={t('insights.floors')} value={d.summary.totalFloors} />
            <StatTile label={t('insights.withCoordinates')} value={d.geographic.withCoordinates} hint={pct(d.summary.coordinatesPercentage)} />
          </StatRow>
          <Grid>
            <BreakdownBar title={t('insights.byBuilding')} data={(d.byBuilding ?? []).map((b) => ({ label: b.building || t('common.none'), value: b.count }))} />
            <BreakdownBar title={t('insights.byFloor')} data={(d.byFloor ?? []).map((f) => ({ label: f.floor || t('common.none'), value: f.count }))} />
            <TrendChart title={t('insights.created')} data={d.creationTrends} />
          </Grid>
        </>
      )}
    </Stats>
  )
}

export function ScanInsights({ map }: { map?: ReactNode }) {
  const { t } = useTranslation()
  const q = useQuery({ queryKey: ['stats', 'scanLogs'], queryFn: () => api.scanLogs.statistics(), select: (r) => r.data })
  const users = useQuery({ queryKey: ['users', 'options', {}], queryFn: () => api.users.list({ limit: 100 }), select: (r) => r.data ?? [] })
  const nameOf = (id: string) => users.data?.find((u) => u.id === id)?.fullName ?? id.slice(-6)
  return (
    <Stats query={q}>
      {(d) => (
        <>
          <StatRow label={t('insights.summary')}>
            <StatTile label={t('insights.scans')} value={d.total.count} link={{ to: '/scan-logs' }} />
            <StatTile label={t('insights.successRate')} value={pct(d.summary.successRate)} />
            <StatTile label={t('scanLogs.withGps')} value={d.geographic.withCoordinates} hint={pct(d.summary.coordinatesPercentage)} link={{ to: '/scan-logs', search: { hasCoordinates: true } }} />
            <StatTile label={t('insights.perDay')} value={formatNumber(d.summary.averageScansPerDay)} />
          </StatRow>
          <Grid>
            <Donut title={t('scanLogs.method')} data={(d.byMethod ?? []).map((m) => ({ label: t(`scanMethod.${m.method}`), value: m.count }))} />
            <Donut
              title={t('scanLogs.result')}
              data={(
                [
                  ['Success', '#1f6f5c'],
                  ['Invalid ID', '#b42318'],
                  ['Asset Not Found', '#ff5a1f'],
                ] as const
              ).map(([result, color]) => ({ label: t(`scanResult.${result}`), value: d.byResult?.find((r) => r.result === result)?.count ?? 0, color }))}
            />
            <TrendChart title={t('insights.scansOverTime')} data={d.scanTrends} />
            <BreakdownBar title={t('insights.topScanners')} data={(d.topScanners ?? []).map((s) => ({ label: nameOf(s.userId), value: s.count }))} />
          </Grid>
          {map}
        </>
      )}
    </Stats>
  )
}

export function MovementInsights() {
  const { t } = useTranslation()
  const q = useQuery({ queryKey: ['stats', 'movements'], queryFn: () => api.movements.statistics(), select: (r) => r.data })
  return (
    <Stats query={q}>
      {(d) => (
        <>
          <StatRow label={t('insights.summary')}>
            <StatTile label={t('nav.movements')} value={d.total.count} link={{ to: '/movements' }} />
            <StatTile label={t('insights.thisWeek')} value={d.summary.movementsThisWeek} />
            <StatTile label={t('insights.thisMonth')} value={d.summary.movementsThisMonth} />
            <StatTile label={t('insights.mostActive')} value={d.summary.mostActiveAsset || t('common.none')} hint={d.summary.mostActiveLocation || undefined} />
          </StatRow>
          <Grid>
            <Donut
              title={t('insights.movementType')}
              data={[
                { label: t('insights.locToLoc'), value: d.byMovementType.locationToLocation },
                { label: t('insights.locToUser'), value: d.byMovementType.locationToUser },
                { label: t('insights.userToLoc'), value: d.byMovementType.userToLocation },
                { label: t('insights.userToUser'), value: d.byMovementType.userToUser },
                { label: t('insights.newAsset'), value: d.byMovementType.newAsset },
              ]}
            />
            <TrendChart title={t('insights.movementsOverTime')} data={d.movementTrends} />
            <LocationFlow rows={d.byLocation ?? []} />
            <BreakdownBar title={t('insights.byUser')} data={(d.byUser ?? []).map((u) => ({ label: u.userName, value: u.movementCount }))} />
          </Grid>
        </>
      )}
    </Stats>
  )
}

/** In/out/net per location as a table: three numbers per row read better than a stacked chart. */
function LocationFlow({ rows }: { rows: { locationId: string; locationName: string; locationCode: string; incomingCount: number; outgoingCount: number; netMovement: number }[] }) {
  const { t } = useTranslation()
  const top = [...rows].sort((a, b) => b.incomingCount + b.outgoingCount - (a.incomingCount + a.outgoingCount)).slice(0, 10)
  return (
    <div className="panel overflow-x-auto p-4">
      <table className="w-full text-sm">
        <caption className="mb-3 text-left text-sm font-semibold">{t('insights.byLocationFlow')}</caption>
        <thead className="text-ink-2">
          <tr>
            <th scope="col" className="py-1 text-left font-medium">{t('assets.location')}</th>
            <th scope="col" className="py-1 text-right font-medium">{t('insights.in')}</th>
            <th scope="col" className="py-1 text-right font-medium">{t('insights.out')}</th>
            <th scope="col" className="py-1 text-right font-medium">{t('insights.net')}</th>
          </tr>
        </thead>
        <tbody>
          {top.length === 0 && (
            <tr>
              <td colSpan={4} className="py-6 text-center text-ink-2">{t('charts.noData')}</td>
            </tr>
          )}
          {top.map((r) => (
            <tr key={r.locationId} className="border-t border-rule">
              <th scope="row" className="py-1.5 text-left font-normal">
                {r.locationName} <span className="code text-xs text-ink-2">{r.locationCode}</span>
              </th>
              <td className="py-1.5 text-right tabular-nums">{formatNumber(r.incomingCount)}</td>
              <td className="py-1.5 text-right tabular-nums">{formatNumber(r.outgoingCount)}</td>
              <td className={`py-1.5 text-right font-medium tabular-nums ${r.netMovement > 0 ? 'text-ledger' : r.netMovement < 0 ? 'text-sticker-ink' : ''}`}>
                {r.netMovement > 0 ? '+' : ''}
                {formatNumber(r.netMovement)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function IssueInsights() {
  const { t } = useTranslation()
  const q = useQuery({ queryKey: ['stats', 'issues'], queryFn: () => api.issues.statistics(), select: (r) => r.data })
  return (
    <Stats query={q}>
      {(d) => (
        <>
          <StatRow label={t('insights.summary')}>
            <StatTile label={t('nav.issues')} value={d.total.count} link={{ to: '/issues', search: { scope: 'all' } }} />
            <StatTile label={t('issueStatus.Open')} value={d.byStatus.open} link={{ to: '/issues', search: { status: 'Open', scope: 'all' } }} />
            <StatTile
              label={t('insights.criticalOpen')}
              value={d.summary.criticalUnresolvedCount}
              sticker={d.summary.criticalUnresolvedCount > 0 ? t('dashboard.sticker') : undefined}
              link={{ to: '/issues', search: { priority: 'Critical', scope: 'all' } }}
            />
            <StatTile label={t('profile.avgResolution')} value={t('profile.days', { count: Math.round(d.summary.averageResolutionTimeInDays) })} />
          </StatRow>
          <Grid>
            <Donut
              title={t('issues.status')}
              data={(['open', 'inProgress', 'resolved', 'closed'] as const).map((k, i) => ({ label: t(`issueStatus.${(['Open', 'In Progress', 'Resolved', 'Closed'] as const)[i]}`), value: d.byStatus[k] }))}
            />
            <Donut
              title={t('issues.priority')}
              data={(['low', 'medium', 'high', 'critical'] as const).map((k, i) => ({ label: t(`priority.${(['Low', 'Medium', 'High', 'Critical'] as const)[i]}`), value: d.byPriority[k] }))}
              colors={['#868379', '#8a6a48', '#b0380b', '#ff5a1f']}
            />
            <BreakdownBar title={t('issues.type')} data={Object.entries(d.byType.types ?? {}).map(([label, value]) => ({ label, value }))} />
            <TrendChart title={t('insights.reported')} data={d.creationTrends} />
          </Grid>
        </>
      )}
    </Stats>
  )
}

export function MaintenanceInsights() {
  const { t } = useTranslation()
  const schedules = useQuery({ queryKey: ['stats', 'schedules'], queryFn: () => api.schedules.statistics(), select: (r) => r.data })
  const records = useQuery({ queryKey: ['stats', 'records'], queryFn: () => api.records.statistics(), select: (r) => r.data })
  return (
    <Stats query={schedules}>
      {(s) => (
        <>
          <StatRow label={t('insights.summary')}>
            <StatTile label={t('maintenance.schedules')} value={s.total.count} link={{ to: '/maintenance' }} />
            <StatTile label={t('maintenance.upcoming')} value={s.summary.upcomingMaintenanceCount} link={{ to: '/maintenance', search: { view: 'upcoming' } }} />
            <StatTile
              label={t('maintenance.overdue')}
              value={s.summary.overdueMaintenanceCount}
              sticker={s.summary.overdueMaintenanceCount > 0 ? t('dashboard.sticker') : undefined}
              link={{ to: '/maintenance', search: { view: 'overdue' } }}
            />
            <StatTile label={t('insights.uncovered')} value={s.summary.assetsWithoutScheduledMaintenance} hint={t('insights.uncoveredHint')} />
          </StatRow>
          <Grid>
            <Donut
              title={t('maintenance.type')}
              data={(['preventive', 'corrective', 'inspection', 'calibration'] as const).map((k, i) => ({ label: t(`maintenanceType.${(['Preventive', 'Corrective', 'Inspection', 'Calibration'] as const)[i]}`), value: s.byType[k] }))}
            />
            <Donut
              title={t('maintenance.state')}
              data={(['active', 'paused', 'stopped', 'completed'] as const).map((k, i) => ({ label: t(`scheduleState.${(['Active', 'Paused', 'Stopped', 'Completed'] as const)[i]}`), value: s.byStatus[k] }))}
            />
          </Grid>
          <Stats query={records}>
            {(r) => (
              <>
                <StatRow label={t('maintenance.records')}>
                  <StatTile label={t('maintenance.records')} value={r.total.count} link={{ to: '/maintenance', search: { tab: 'records' } }} />
                  <StatTile label={t('insights.totalCost')} value={formatAmount(r.costStatistics.totalCost) ?? '0'} />
                  <StatTile label={t('insights.avgCost')} value={formatAmount(r.costStatistics.averageCost) ?? '0'} />
                  <StatTile label={t('insights.vendors')} value={r.summary.totalUniqueVendors} />
                </StatRow>
                <Grid>
                  <BreakdownBar title={t('insights.costByMonth')} valueLabel={t('charts.amount')} data={(r.monthlyTrends ?? []).map((m) => ({ label: m.month, value: m.totalCost }))} max={12} />
                  <TrendChart title={t('insights.completed')} data={r.completionTrend} />
                  <BreakdownBar title={t('insights.byVendor')} valueLabel={t('charts.amount')} data={(r.byVendor ?? []).map((v) => ({ label: v.vendorName, value: v.totalCost }))} />
                  <BreakdownBar title={t('insights.byPerformer')} data={(r.byPerformer ?? []).map((p) => ({ label: p.userName, value: p.count }))} />
                </Grid>
              </>
            )}
          </Stats>
        </>
      )}
    </Stats>
  )
}

export function NotificationInsights() {
  const { t } = useTranslation()
  const q = useQuery({ queryKey: ['stats', 'notifications'], queryFn: () => api.notifications.statistics(), select: (r) => r.data })
  return (
    <Stats query={q}>
      {(d) => (
        <>
          <StatRow label={t('insights.summary')}>
            <StatTile label={t('nav.notifications')} value={d.total.count} />
            <StatTile label={t('notifications.unread')} value={d.byStatus.unread} hint={pct(d.summary.unreadPercentage)} />
            <StatTile label={t('notifications.read')} value={d.byStatus.read} hint={pct(d.summary.readPercentage)} />
          </StatRow>
          <Grid>
            <BreakdownBar
              title={t('notifications.type')}
              data={(
                [
                  ['maintenance', 'MAINTENANCE'],
                  ['warranty', 'WARRANTY'],
                  ['issue', 'ISSUE'],
                  ['movement', 'MOVEMENT'],
                  ['statusChange', 'STATUS_CHANGE'],
                  ['locationChange', 'LOCATION_CHANGE'],
                  ['categoryChange', 'CATEGORY_CHANGE'],
                ] as const
              ).map(([k, type]) => ({ label: t(`notificationType.${type}`), value: d.byType[k] }))}
            />
            <TrendChart title={t('insights.sent')} data={d.creationTrends} />
          </Grid>
        </>
      )}
    </Stats>
  )
}
