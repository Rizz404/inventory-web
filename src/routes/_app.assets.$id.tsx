import { useQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowLeft, QrCode } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '@/api/resources'
import type { Asset } from '@/api/types'
import { ConditionChip, IssueStatusChip, PriorityChip, StatusChip } from '@/components/Chip'
import { ErrorPanel, Loading } from '@/components/QueryState'
import { ThermalLabel } from '@/components/ThermalLabel'
import { Waybill } from '@/components/Waybill'
import { formatAmount, formatDate, warrantyState } from '@/format'

export const Route = createFileRoute('/_app/assets/$id')({
  component: AssetDetail,
})

function AssetDetail() {
  const { id } = Route.useParams()
  const { t } = useTranslation()
  const q = useQuery({ queryKey: ['assets', 'detail', id], queryFn: () => api.assets.get(id) })

  return (
    <>
      <Link to="/assets" className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink-2 hover:text-ink">
        <ArrowLeft size={15} aria-hidden />
        {t('assets.back')}
      </Link>
      {q.isPending ? (
        <Loading />
      ) : q.isError ? (
        <ErrorPanel error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <AssetBody asset={q.data.data} />
      )}
    </>
  )
}

function AssetBody({ asset: a }: { asset: Asset }) {
  const { t } = useTranslation()
  const w = warrantyState(a.warrantyEnd)

  return (
    <div className="grid gap-8 xl:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
      <div className="space-y-6">
        <h1 className="sr-only">
          {a.assetTag} {a.assetName}
        </h1>
        <ThermalLabel
          tag={a.assetTag}
          name={a.assetName}
          matrix={
            a.dataMatrixImageUrl ? (
              <img src={a.dataMatrixImageUrl} alt={t('assets.matrixAlt', { tag: a.assetTag })} className="size-full object-contain" />
            ) : (
              <div className="grid size-full place-items-center rounded-sm border border-dashed border-rule-strong p-1 text-center text-[11px] leading-tight text-ink-3">
                <QrCode size={20} aria-hidden />
                {t('assets.noMatrix')}
              </div>
            )
          }
          meta={a.category?.categoryName}
          sticker={<StatusChip value={a.status} />}
        />

        <section aria-labelledby="details">
          <h2 id="details" className="mb-2 font-semibold">
            {t('assets.details')}
          </h2>
          <dl className="panel divide-y divide-rule text-sm">
            <Row label={t('assets.condition')}>
              <ConditionChip value={a.condition} />
            </Row>
            <Row label={t('assets.location')}>
              {a.location && (
                <>
                  {a.location.locationName} <span className="code text-ink-2">{a.location.locationCode}</span>
                </>
              )}
            </Row>
            <Row label={t('assets.holder')}>{a.assignedTo?.fullName ?? t('assets.unassigned')}</Row>
            <Row label={t('assets.category')}>
              {a.category && (
                <>
                  {a.category.categoryName} <span className="code text-ink-2">{a.category.categoryCode}</span>
                </>
              )}
            </Row>
            <Row label={t('assets.brand')}>{a.brand}</Row>
            <Row label={t('assets.model')}>{a.model}</Row>
            <Row label={t('assets.serial')}>{a.serialNumber && <span className="code">{a.serialNumber}</span>}</Row>
            <Row label={t('assets.vendor')}>{a.vendorName}</Row>
            <Row label={t('assets.purchaseDate')}>{formatDate(a.purchaseDate)}</Row>
            <Row label={t('assets.purchasePrice')}>{formatAmount(a.purchasePrice)}</Row>
            <Row label={t('assets.warrantyEnd')}>
              {a.warrantyEnd && (
                <>
                  {formatDate(a.warrantyEnd)}
                  {w && (
                    <span className={`ml-2 text-xs font-semibold ${w === 'expiring' ? 'text-sticker-ink' : 'text-ink-3'}`}>
                      {t(w === 'expiring' ? 'assets.warrantyExpiring' : 'assets.warrantyExpired')}
                    </span>
                  )}
                </>
              )}
            </Row>
          </dl>
        </section>
      </div>

      <div className="space-y-8">
        <History assetId={a.id} />
        <Issues assetId={a.id} />
      </div>
    </div>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  const { t } = useTranslation()
  return (
    <div className="grid grid-cols-[9rem_minmax(0,1fr)] gap-3 px-4 py-2.5">
      <dt className="text-ink-2">{label}</dt>
      <dd className="min-w-0 break-words tabular-nums">{children || <span className="text-ink-3">{t('common.none')}</span>}</dd>
    </div>
  )
}

function History({ assetId }: { assetId: string }) {
  const { t } = useTranslation()
  const q = useQuery({
    queryKey: ['movements', 'asset', assetId],
    queryFn: () => api.movements.byAsset(assetId, { limit: 20, sortBy: 'movementDate', sortOrder: 'desc' }),
  })
  return (
    <section aria-labelledby="history">
      <h2 id="history" className="mb-2 font-semibold">
        {t('assets.history')}
      </h2>
      <div className="panel px-4">
        {q.isPending ? (
          <Loading className="px-0" />
        ) : q.isError ? (
          <div className="py-4">
            <ErrorPanel error={q.error} onRetry={() => q.refetch()} />
          </div>
        ) : q.data.data.length === 0 ? (
          <p className="py-6 text-ink-2">{t('assets.noHistory')}</p>
        ) : (
          <ul className="divide-y divide-rule">
            {q.data.data.map((m) => (
              <Waybill
                key={m.id}
                from={{ location: m.fromLocation?.locationName, person: m.fromUser?.fullName }}
                to={{ location: m.toLocation?.locationName, person: m.toUser?.fullName }}
                date={m.movementDate}
                by={m.movedBy?.fullName}
              />
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

function Issues({ assetId }: { assetId: string }) {
  const { t } = useTranslation()
  const q = useQuery({
    queryKey: ['issues', 'asset', assetId],
    // Backend default order is reported_date DESC; older deployments 500 on an explicit sortBy.
    queryFn: () => api.issues.list({ assetId, limit: 10 }),
  })
  return (
    <section aria-labelledby="issues">
      <h2 id="issues" className="mb-2 font-semibold">
        {t('assets.issues')}
      </h2>
      <div className="panel px-4">
        {q.isPending ? (
          <Loading className="px-0" />
        ) : q.isError ? (
          <div className="py-4">
            <ErrorPanel error={q.error} onRetry={() => q.refetch()} />
          </div>
        ) : q.data.data.length === 0 ? (
          <p className="py-6 text-ink-2">{t('assets.noIssues')}</p>
        ) : (
          <ul className="divide-y divide-rule">
            {q.data.data.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <span className="min-w-0">
                  <span className="block font-medium">{i.title}</span>
                  <span className="text-sm text-ink-2">
                    {i.issueType} · {formatDate(i.reportedDate)}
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
    </section>
  )
}
