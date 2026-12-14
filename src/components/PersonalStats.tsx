import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { ISSUE_STATUSES, PRIORITIES } from '@/api/enums'
import type { AssetCondition, IssuePriority, IssueStatus } from '@/api/types'
import { formatAmount, formatDate } from '@/format'
import { usePersonalStats } from '@/lib/stats'
import { ConditionChip, IssueStatusChip, PriorityChip } from './Chip'
import { Empty, ErrorPanel, Skeleton } from './QueryState'
import { StatRow, StatTile } from './StatTile'

/** Personal statistics (PROF-3): held assets, own issue reports and account summary. */
export function PersonalStats({ compact = false }: { compact?: boolean }) {
  const { t } = useTranslation()
  const q = usePersonalStats()
  if (q.isPending) return <Skeleton rows={4} />
  if (q.isError) return <ErrorPanel error={q.error} onRetry={() => q.refetch()} />

  const { assets, issueReports: issues, summary } = q.data
  const items = assets.items ?? []
  const recent = issues.recentIssues ?? []

  return (
    <div className="space-y-6">
      <StatRow label={t('profile.myStats')}>
        <StatTile
          label={t('profile.myAssets')}
          value={assets.total.count}
          hint={`${t('profile.assetValue')}: ${formatAmount(assets.total.totalValue) ?? '0'}`}
          link={{ to: '/assets', search: { mine: true } }}
        />
        <StatTile label={t('profile.openIssues')} value={issues.summary.openIssuesCount} link={{ to: '/issues', search: { status: 'Open' } }} />
        <StatTile label={t('profile.resolvedIssues')} value={issues.summary.resolvedIssuesCount} />
        <StatTile label={t('profile.avgResolution')} value={t('profile.days', { count: Math.round(issues.summary.averageResolutionDays) })} />
      </StatRow>

      <div className={`grid gap-6 ${compact ? '' : 'xl:grid-cols-2'}`}>
        <section aria-labelledby="my-assets">
          <h2 id="my-assets" className="mb-2 font-semibold">
            {t('profile.myAssets')}
          </h2>
          <div className="panel">
            {items.length === 0 ? (
              <Empty title={t('profile.noAssets')} />
            ) : (
              <ul className="divide-y divide-rule">
                {items.slice(0, compact ? 5 : 20).map((a) => (
                  <li key={a.assetId} className="flex items-center gap-3 px-4 py-3">
                    <span className="min-w-0 flex-1">
                      <Link to="/assets/$id" params={{ id: a.assetId }} className="code block font-bold hover:underline">
                        {a.assetTag}
                      </Link>
                      <span className="block truncate text-sm">{a.name}</span>
                      <span className="block text-xs text-ink-2">
                        {a.category} · {t('profile.assigned', { date: formatDate(a.assignedDate) ?? '' })}
                      </span>
                    </span>
                    <ConditionChip value={a.condition as AssetCondition} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section aria-labelledby="my-issues">
          <h2 id="my-issues" className="mb-2 font-semibold">
            {t('profile.recentIssues')}
          </h2>
          <div className="panel">
            {recent.length === 0 ? (
              <Empty title={t('profile.noIssues')} />
            ) : (
              <ul className="divide-y divide-rule">
                {recent.map((i) => (
                  <li key={i.issueId} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                    <span className="min-w-0">
                      <Link to="/issues/$id" params={{ id: i.issueId }} className="block font-medium hover:underline">
                        {i.title}
                      </Link>
                      <span className="text-xs text-ink-2">
                        {i.assetTag && <span className="code mr-2">{i.assetTag}</span>}
                        {formatDate(i.reportedDate)}
                      </span>
                    </span>
                    <span className="flex gap-1.5">
                      {PRIORITIES.includes(i.priority as IssuePriority) && <PriorityChip value={i.priority as IssuePriority} />}
                      {ISSUE_STATUSES.includes(i.status as IssueStatus) && <IssueStatusChip value={i.status as IssueStatus} />}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      {!compact && (
        <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-ink-2">{t('profile.memberSince')}</dt>
            <dd>{formatDate(summary.accountCreatedDate)}</dd>
          </div>
          <div>
            <dt className="text-ink-2">{t('profile.accountAge')}</dt>
            <dd>{summary.accountAge}</dd>
          </div>
          <div>
            <dt className="text-ink-2">{t('profile.lastLogin')}</dt>
            <dd>{formatDate(summary.lastLogin) ?? t('users.never')}</dd>
          </div>
        </dl>
      )}
    </div>
  )
}
