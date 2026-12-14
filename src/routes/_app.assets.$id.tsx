import { useQuery } from '@tanstack/react-query'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { ArrowLeft, ArrowLeftRight, CalendarPlus, ClipboardCheck, Copy, Pencil, QrCode, Trash2, TriangleAlert } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '@/api/resources'
import type { Asset } from '@/api/types'
import { useCan } from '@/auth'
import { ConditionChip, IssueStatusChip, PriorityChip, ResultChip, ScanResultChip, ScheduleStateChip, StatusChip } from '@/components/Chip'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { ErrorPanel, Loading } from '@/components/QueryState'
import { ThermalLabel } from '@/components/ThermalLabel'
import { Waybill } from '@/components/Waybill'
import { AssetForm } from '@/features/assets/AssetForm'
import { AssetPhotos } from '@/features/assets/AssetPhotos'
import { DuplicateWizard } from '@/features/assets/DuplicateWizard'
import { IssueReportForm } from '@/features/issues/IssueReportForm'
import { RecordForm } from '@/features/maintenance/RecordForm'
import { ScheduleForm } from '@/features/maintenance/ScheduleForm'
import { MovementForm } from '@/features/movements/MovementForm'
import { formatAmount, formatDate, formatDateTime, warrantyState } from '@/format'
import { useInvalidate } from '@/lib/mutations'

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
      {q.isPending ? <Loading /> : q.isError ? <ErrorPanel error={q.error} onRetry={() => q.refetch()} /> : <AssetBody asset={q.data.data} />}
    </>
  )
}

type Dialog = 'edit' | 'delete' | 'move' | 'report' | 'schedule' | 'record' | 'duplicate' | null

function AssetBody({ asset: a }: { asset: Asset }) {
  const { t } = useTranslation()
  const can = useCan()
  const navigate = useNavigate()
  const invalidate = useInvalidate()
  const [open, setOpen] = useState<Dialog>(null)
  const w = warrantyState(a.warrantyEnd)
  const close = () => setOpen(null)
  const ops = can('assets.write')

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

        <section aria-label={t('assetDetail.actions')} className="flex flex-wrap gap-2">
          {can('movements.write') && (
            <Action icon={<ArrowLeftRight size={15} />} onClick={() => setOpen('move')}>
              {t('assetDetail.move')}
            </Action>
          )}
          {can('issues.create') && (
            <Action icon={<TriangleAlert size={15} />} onClick={() => setOpen('report')}>
              {t('assetDetail.report')}
            </Action>
          )}
          {can('maintenance.write') && (
            <>
              <Action icon={<CalendarPlus size={15} />} onClick={() => setOpen('schedule')}>
                {t('assetDetail.schedule')}
              </Action>
              <Action icon={<ClipboardCheck size={15} />} onClick={() => setOpen('record')}>
                {t('assetDetail.record')}
              </Action>
            </>
          )}
          {ops && (
            <>
              <Action icon={<Pencil size={15} />} onClick={() => setOpen('edit')}>
                {t('common.edit')}
              </Action>
              <Action icon={<Copy size={15} />} onClick={() => setOpen('duplicate')}>
                {t('duplicate.open')}
              </Action>
              <button type="button" className="btn text-danger hover:bg-danger-tint" onClick={() => setOpen('delete')}>
                <Trash2 size={15} aria-hidden />
                {t('common.delete')}
              </button>
            </>
          )}
        </section>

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

        <AssetPhotos asset={a} canEdit={ops} />
      </div>

      <div className="space-y-8">
        <History assetId={a.id} />
        <Issues assetId={a.id} />
        {can('maintenance.view') && <Maintenance assetId={a.id} />}
        <Scans assetId={a.id} />
      </div>

      {open === 'edit' && <AssetForm asset={a} onClose={close} />}
      {open === 'move' && <MovementForm assetId={a.id} onClose={close} />}
      {open === 'duplicate' && <DuplicateWizard source={a} onClose={close} />}
      {open === 'report' && <IssueReportForm assetId={a.id} onClose={close} />}
      {open === 'schedule' && <ScheduleForm assetId={a.id} onClose={close} />}
      {open === 'record' && <RecordForm assetId={a.id} onClose={close} />}
      {open === 'delete' && (
        <ConfirmDialog
          title={t('delete.one', { name: a.assetTag })}
          body={t('assetDetail.deleteBody')}
          confirmLabel={t('common.delete')}
          onClose={close}
          onConfirm={async () => {
            await api.assets.remove(a.id)
            await invalidate('assets')
            await navigate({ to: '/assets' })
          }}
        />
      )}
    </div>
  )
}

function Action({ icon, onClick, children }: { icon: ReactNode; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className="btn" onClick={onClick}>
      <span aria-hidden>{icon}</span>
      {children}
    </button>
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

/** A titled panel that renders loading, error, empty and list states for one related list. */
function Related<T>({
  id,
  title,
  query,
  empty,
  more,
  children,
}: {
  id: string
  title: string
  query: { isPending: boolean; isError: boolean; error: Error | null; refetch: () => unknown; data?: T[] }
  empty: string
  more?: ReactNode
  children: (rows: T[]) => ReactNode
}) {
  const rows = query.data ?? []
  return (
    <section aria-labelledby={id}>
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <h2 id={id} className="font-semibold">
          {title}
        </h2>
        {more}
      </div>
      <div className="panel px-4">
        {query.isPending ? (
          <Loading className="px-0" />
        ) : query.isError ? (
          <div className="py-4">
            <ErrorPanel error={query.error!} onRetry={() => query.refetch()} />
          </div>
        ) : rows.length === 0 ? (
          <p className="py-6 text-ink-2">{empty}</p>
        ) : (
          <ul className="divide-y divide-rule">{children(rows)}</ul>
        )}
      </div>
    </section>
  )
}

function History({ assetId }: { assetId: string }) {
  const { t } = useTranslation()
  const can = useCan()
  const q = useQuery({
    queryKey: ['movements', 'asset', assetId],
    queryFn: () => api.movements.byAsset(assetId, { limit: 20, sortBy: 'movementDate', sortOrder: 'desc' }),
    select: (r) => r.data ?? [],
  })
  return (
    <Related
      id="history"
      title={t('assets.history')}
      query={q}
      empty={t('assets.noHistory')}
      more={can('movements.view') && <MoreLink to="/movements" search={{ assetId }} />}
    >
      {(rows) =>
        rows.map((m) => (
          <Waybill
            key={m.id}
            from={{ location: m.fromLocation?.locationName, person: m.fromUser?.fullName }}
            to={{ location: m.toLocation?.locationName, person: m.toUser?.fullName }}
            date={m.movementDate}
            by={m.movedBy?.fullName}
            notes={m.notes}
          />
        ))
      }
    </Related>
  )
}

function Issues({ assetId }: { assetId: string }) {
  const { t } = useTranslation()
  const q = useQuery({
    queryKey: ['issues', 'asset', assetId],
    // Backend default order is reported_date DESC.
    queryFn: () => api.issues.list({ assetId, limit: 10 }),
    select: (r) => r.data ?? [],
  })
  return (
    <Related id="issues" title={t('assets.issues')} query={q} empty={t('assets.noIssues')} more={<MoreLink to="/issues" search={{ assetId, scope: 'all' }} />}>
      {(rows) =>
        rows.map((i) => (
          <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
            <span className="min-w-0">
              <Link to="/issues/$id" params={{ id: i.id }} className="block font-medium hover:underline">
                {i.title}
              </Link>
              <span className="text-sm text-ink-2">
                {i.issueType} · {formatDate(i.reportedDate)}
              </span>
            </span>
            <span className="flex gap-1.5">
              <PriorityChip value={i.priority} />
              <IssueStatusChip value={i.status} />
            </span>
          </li>
        ))
      }
    </Related>
  )
}

function Maintenance({ assetId }: { assetId: string }) {
  const { t } = useTranslation()
  const schedules = useQuery({
    queryKey: ['schedules', 'asset', assetId],
    queryFn: () => api.schedules.list({ assetId, limit: 10, sortBy: 'nextScheduledDate', sortOrder: 'asc' }),
    select: (r) => r.data ?? [],
  })
  const records = useQuery({
    queryKey: ['records', 'asset', assetId],
    queryFn: () => api.records.list({ assetId, limit: 10, sortBy: 'maintenanceDate', sortOrder: 'desc' }),
    select: (r) => r.data ?? [],
  })
  return (
    <>
      <Related id="schedules" title={t('assetDetail.schedules')} query={schedules} empty={t('assetDetail.noSchedules')} more={<MoreLink to="/maintenance" search={{ assetId }} />}>
        {(rows) =>
          rows.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <span className="min-w-0">
                <span className="block font-medium">{s.title}</span>
                <span className="text-sm text-ink-2">
                  {t(`maintenanceType.${s.maintenanceType}`)} · {formatDate(s.nextScheduledDate)}
                </span>
              </span>
              <ScheduleStateChip value={s.state} />
            </li>
          ))
        }
      </Related>
      <Related id="records" title={t('assetDetail.records')} query={records} empty={t('assetDetail.noRecords')} more={<MoreLink to="/maintenance" search={{ tab: 'records', assetId }} />}>
        {(rows) =>
          rows.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <span className="min-w-0">
                <span className="block font-medium">{r.title}</span>
                <span className="text-sm text-ink-2">
                  {formatDate(r.maintenanceDate)}
                  {r.actualCost != null && ` · ${formatAmount(r.actualCost)}`}
                </span>
              </span>
              <ResultChip value={r.result} />
            </li>
          ))
        }
      </Related>
    </>
  )
}

function Scans({ assetId }: { assetId: string }) {
  const { t } = useTranslation()
  const can = useCan()
  const q = useQuery({
    queryKey: ['scanLogs', 'asset', assetId],
    queryFn: () => api.scanLogs.byAsset(assetId, { limit: 10, sortBy: 'scanTimestamp', sortOrder: 'desc' }),
    select: (r) => r.data ?? [],
  })
  return (
    <Related
      id="scans"
      title={t('assetDetail.scans')}
      query={q}
      empty={t('assetDetail.noScans')}
      more={can('scanLogs.view') && <MoreLink to="/scan-logs" search={{ assetId }} />}
    >
      {(rows) =>
        rows.map((l) => (
          <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
            <span>
              <time dateTime={l.scanTimestamp}>{formatDateTime(l.scanTimestamp)}</time>
              <span className="text-ink-2"> · {t(`scanMethod.${l.scanMethod}`)}</span>
            </span>
            <ScanResultChip value={l.scanResult} />
          </li>
        ))
      }
    </Related>
  )
}

function MoreLink({ to, search }: { to: '/movements' | '/issues' | '/maintenance' | '/scan-logs'; search: Record<string, string> }) {
  const { t } = useTranslation()
  return (
    <Link to={to} search={search} className="text-sm text-ink-2 underline hover:text-ink">
      {t('dashboard.viewAll')}
    </Link>
  )
}
