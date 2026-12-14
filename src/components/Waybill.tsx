import { Link } from '@tanstack/react-router'
import { ArrowRight, MapPin, UserRound } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { formatDate } from '@/format'

export interface Stop {
  location?: string | null
  person?: string | null
}

/** A movement as a waybill routing strip: tag, then FROM -> TO stops. */
export function Waybill({
  assetId,
  tag,
  name,
  from,
  to,
  date,
  by,
  notes,
  actions,
  select,
}: {
  assetId?: string
  tag?: string
  name?: string
  from: Stop
  to: Stop
  date: string
  by?: string
  notes?: string | null
  /** Row actions (edit, delete) rendered after the date column. */
  actions?: ReactNode
  /** Selection checkbox rendered before the strip. */
  select?: ReactNode
}) {
  const { t } = useTranslation()
  return (
    <li className={`grid gap-2 py-3 sm:items-center ${actions ? 'sm:grid-cols-[minmax(0,1fr)_auto_auto]' : 'sm:grid-cols-[minmax(0,1fr)_auto]'}`}>
      <div className="flex min-w-0 gap-3">
        {select && <span className="pt-0.5">{select}</span>}
        <div className="min-w-0 flex-1">
        {tag && (
          <p className="flex min-w-0 items-baseline gap-2">
            {assetId ? (
              <Link to="/assets/$id" params={{ id: assetId }} className="code font-bold hover:underline">
                {tag}
              </Link>
            ) : (
              <span className="code font-bold">{tag}</span>
            )}
            <span className="truncate text-sm text-ink-2">{name}</span>
          </p>
        )}
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <StopLabel label={t('movement.from')} stop={from} />
          <ArrowRight size={15} className="shrink-0 text-sticker-ink" aria-hidden />
          <StopLabel label={t('movement.to')} stop={to} />
        </div>
        {notes && <p className="mt-1 line-clamp-2 text-sm text-ink-2">{notes}</p>}
        </div>
      </div>
      <p className="text-sm text-ink-2 sm:text-right">
        <time dateTime={date}>{formatDate(date)}</time>
        {by && <span className="block text-xs">{t('movement.by', { name: by })}</span>}
      </p>
      {actions && <div className="flex gap-1 sm:justify-end">{actions}</div>}
    </li>
  )
}

function StopLabel({ label, stop }: { label: string; stop: Stop }) {
  const { t } = useTranslation()
  const empty = !stop.location && !stop.person
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5 rounded-sm border border-rule px-1.5 py-0.5">
      <span className="sr-only">{label}:</span>
      {empty && <span className="text-ink-3">{t('movement.notSet')}</span>}
      {stop.location && (
        <span className="inline-flex items-center gap-1">
          <MapPin size={13} aria-hidden className="text-ink-3" />
          {stop.location}
        </span>
      )}
      {stop.person && (
        <span className="inline-flex items-center gap-1">
          <UserRound size={13} aria-hidden className="text-ink-3" />
          {stop.person}
        </span>
      )}
    </span>
  )
}
