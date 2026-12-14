import { useQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '@/api/resources'
import type { IssueReport } from '@/api/types'
import { requireRole, useCan } from '@/auth'
import { IssueStatusChip, PriorityChip } from '@/components/Chip'
import { ErrorPanel, Loading } from '@/components/QueryState'
import { TriagePanel } from '@/features/issues/TriagePanel'
import { formatDate } from '@/format'

export const Route = createFileRoute('/_app/issues_/$id')({
  beforeLoad: requireRole('issues.view'),
  component: IssueDetail,
})

function IssueDetail() {
  const { id } = Route.useParams()
  const { t } = useTranslation()
  const can = useCan()
  const q = useQuery({ queryKey: ['issues', 'detail', id], queryFn: () => api.issues.get(id) })

  return (
    <>
      <Link to="/issues" className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink-2 hover:text-ink">
        <ArrowLeft size={15} aria-hidden />
        {t('issue.back')}
      </Link>
      {q.isPending ? <Loading /> : q.isError ? <ErrorPanel error={q.error} onRetry={() => q.refetch()} /> : <IssueBody issue={q.data.data} aside={can('issues.triage') && <TriagePanel issue={q.data.data} />} />}
    </>
  )
}

function IssueBody({ issue: i, aside }: { issue: IssueReport; aside?: ReactNode }) {
  const { t } = useTranslation()
  return (
    <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
      <div className="space-y-6">
        <div>
          <p className="flex flex-wrap gap-1.5">
            <PriorityChip value={i.priority} />
            <IssueStatusChip value={i.status} />
          </p>
          <h1 className="mt-2 text-2xl font-semibold">{i.title}</h1>
          <p className="mt-1 text-ink-2">{i.issueType}</p>
        </div>
        <section aria-labelledby="issue-description">
          <h2 id="issue-description" className="mb-2 font-semibold">
            {t('issue.description')}
          </h2>
          <p className="panel p-4 whitespace-pre-line">{i.description || <span className="text-ink-3">{t('issue.noDescription')}</span>}</p>
        </section>
        <section aria-labelledby="issue-resolution">
          <h2 id="issue-resolution" className="mb-2 font-semibold">
            {t('issues.resolution')}
          </h2>
          <p className="panel p-4 whitespace-pre-line">{i.resolutionNotes || <span className="text-ink-3">{t('issue.noResolution')}</span>}</p>
        </section>
        {aside}
      </div>
      <section aria-labelledby="issue-details">
        <h2 id="issue-details" className="mb-2 font-semibold">
          {t('issue.details')}
        </h2>
        <dl className="panel divide-y divide-rule text-sm">
          <Row label={t('issues.asset')}>
            {i.asset && (
              <Link to="/assets/$id" params={{ id: i.assetId }} className="hover:underline">
                <span className="code font-bold">{i.asset.assetTag}</span> <span className="text-ink-2">{i.asset.assetName}</span>
              </Link>
            )}
          </Row>
          <Row label={t('issues.reportedBy')}>{i.reportedBy?.fullName}</Row>
          <Row label={t('issues.reportedDate')}>{formatDate(i.reportedDate)}</Row>
          <Row label={t('issues.resolvedBy')}>{i.resolvedBy?.fullName}</Row>
          <Row label={t('issues.resolvedDate')}>{formatDate(i.resolvedDate)}</Row>
        </dl>
      </section>
    </div>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  const { t } = useTranslation()
  return (
    <div className="grid grid-cols-[8rem_minmax(0,1fr)] gap-3 px-4 py-2.5">
      <dt className="text-ink-2">{label}</dt>
      <dd className="min-w-0 break-words">{children || <span className="text-ink-3">{t('common.none')}</span>}</dd>
    </div>
  )
}
