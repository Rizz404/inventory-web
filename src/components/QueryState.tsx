import { Link } from '@tanstack/react-router'
import { LoaderCircle, Lock } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ApiError } from '@/api/client'
import { useErrorMessage } from '@/lib/errors'

export function Loading({ className = '' }: { className?: string }) {
  const { t } = useTranslation()
  return (
    <p role="status" className={`flex items-center gap-2 p-6 text-ink-2 ${className}`}>
      <LoaderCircle size={16} className="animate-spin" aria-hidden />
      {t('common.loading')}
    </p>
  )
}

/** Placeholder rows shaped like the content they stand in for. */
export function Skeleton({ rows = 6, className = '' }: { rows?: number; className?: string }) {
  const { t } = useTranslation()
  return (
    <div role="status" className={`panel divide-y divide-rule ${className}`}>
      <span className="sr-only">{t('common.loading')}</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 px-4 py-3.5" aria-hidden>
          <span className="h-3.5 w-24 animate-pulse rounded-sm bg-rule motion-reduce:animate-none" />
          <span className="h-3.5 flex-1 animate-pulse rounded-sm bg-rule/70 motion-reduce:animate-none" />
          <span className="hidden h-3.5 w-20 animate-pulse rounded-sm bg-rule/70 motion-reduce:animate-none sm:block" />
        </div>
      ))}
    </div>
  )
}

/** Nothing to show: says why and offers the next action. */
export function Empty({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="px-4 py-10 text-center">
      <p className="font-medium">{title}</p>
      {hint && <p className="mx-auto mt-1 max-w-md text-sm text-ink-2">{hint}</p>}
      {action && <div className="mt-4 flex justify-center gap-2">{action}</div>}
    </div>
  )
}

export function Forbidden() {
  const { t } = useTranslation()
  return (
    <div role="alert" className="panel flex flex-wrap items-center gap-4 p-6">
      <Lock size={20} className="shrink-0 text-ink-2" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{t('errors.forbiddenTitle')}</p>
        <p className="text-sm text-ink-2">{t('errors.forbidden')}</p>
      </div>
      <Link to="/" className="btn">
        {t('common.toDashboard')}
      </Link>
    </div>
  )
}

export function ErrorPanel({ error, onRetry }: { error: Error; onRetry?: () => void }) {
  const { t } = useTranslation()
  const message = useErrorMessage()
  if (error instanceof ApiError && error.status === 403) return <Forbidden />
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-danger-tint p-4 text-danger">
      <div>
        <p className="font-semibold">{t('common.errorTitle')}</p>
        <p className="text-sm">{message(error)}</p>
      </div>
      {onRetry && (
        <button type="button" className="btn" onClick={onRetry}>
          {t('common.retry')}
        </button>
      )}
    </div>
  )
}
