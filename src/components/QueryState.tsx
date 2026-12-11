import { LoaderCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'

export function Loading({ className = '' }: { className?: string }) {
  const { t } = useTranslation()
  return (
    <p role="status" className={`flex items-center gap-2 p-6 text-ink-2 ${className}`}>
      <LoaderCircle size={16} className="animate-spin" aria-hidden />
      {t('common.loading')}
    </p>
  )
}

export function ErrorPanel({ error, onRetry }: { error: Error; onRetry?: () => void }) {
  const { t } = useTranslation()
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-danger-tint p-4 text-danger">
      <div>
        <p className="font-semibold">{t('common.errorTitle')}</p>
        <p className="text-sm">{error.message}</p>
      </div>
      {onRetry && (
        <button type="button" className="btn" onClick={onRetry}>
          {t('common.retry')}
        </button>
      )}
    </div>
  )
}
