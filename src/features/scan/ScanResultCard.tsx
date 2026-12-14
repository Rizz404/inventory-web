import { Link } from '@tanstack/react-router'
import { ArrowLeftRight, ClipboardCheck, ExternalLink, QrCode, SearchX, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useCan } from '@/auth'
import { ConditionChip, StatusChip } from '@/components/Chip'
import { ThermalLabel } from '@/components/ThermalLabel'
import { IssueReportForm } from '@/features/issues/IssueReportForm'
import { RecordForm } from '@/features/maintenance/RecordForm'
import { MovementForm } from '@/features/movements/MovementForm'
import type { Lookup } from './lookup'

/** Scan outcome (SCAN-3): found assets render as their thermal label with per-role quick actions. */
export function ScanResultCard({ lookup }: { lookup: Lookup }) {
  const { t } = useTranslation()
  const can = useCan()
  const [open, setOpen] = useState<'move' | 'report' | 'record' | null>(null)

  if (lookup.result !== 'Success') {
    const invalid = lookup.result === 'Invalid ID'
    return (
      <div role="alert" className="panel flex items-start gap-3 p-4">
        {invalid ? <TriangleAlert size={20} className="mt-0.5 shrink-0 text-danger" aria-hidden /> : <SearchX size={20} className="mt-0.5 shrink-0 text-sticker-ink" aria-hidden />}
        <div>
          <p className="font-semibold">{invalid ? t('scan.invalid') : t('scan.notFound', { tag: lookup.tag })}</p>
          <p className="text-sm text-ink-2">{invalid ? t('scan.invalidHint') : t('scan.notFoundHint')}</p>
        </div>
      </div>
    )
  }

  const a = lookup.asset
  return (
    <div className="space-y-3" role="status" aria-label={t('scan.found', { tag: a.assetTag })}>
      <ThermalLabel
        tag={a.assetTag}
        name={a.assetName}
        matrix={
          a.dataMatrixImageUrl ? (
            <img src={a.dataMatrixImageUrl} alt={t('assets.matrixAlt', { tag: a.assetTag })} className="size-full object-contain" />
          ) : (
            <div className="grid size-full place-items-center rounded-sm border border-dashed border-rule-strong text-ink-3">
              <QrCode size={20} aria-hidden />
            </div>
          )
        }
        meta={
          <span className="flex flex-wrap items-center gap-2">
            <ConditionChip value={a.condition} />
            <span>{[a.location?.locationName, a.assignedTo?.fullName].filter(Boolean).join(' · ') || a.category?.categoryName}</span>
          </span>
        }
        sticker={<StatusChip value={a.status} />}
      />
      <div className="flex flex-wrap gap-2">
        <Link to="/assets/$id" params={{ id: a.id }} className="btn btn-primary">
          <ExternalLink size={15} aria-hidden />
          {t('scan.open')}
        </Link>
        {can('movements.write') && (
          <button type="button" className="btn" onClick={() => setOpen('move')}>
            <ArrowLeftRight size={15} aria-hidden />
            {t('assetDetail.move')}
          </button>
        )}
        {can('issues.create') && (
          <button type="button" className="btn" onClick={() => setOpen('report')}>
            <TriangleAlert size={15} aria-hidden />
            {t('assetDetail.report')}
          </button>
        )}
        {can('maintenance.write') && (
          <button type="button" className="btn" onClick={() => setOpen('record')}>
            <ClipboardCheck size={15} aria-hidden />
            {t('assetDetail.record')}
          </button>
        )}
      </div>
      {open === 'move' && <MovementForm assetId={a.id} onClose={() => setOpen(null)} />}
      {open === 'report' && <IssueReportForm assetId={a.id} onClose={() => setOpen(null)} />}
      {open === 'record' && <RecordForm assetId={a.id} onClose={() => setOpen(null)} />}
    </div>
  )
}
