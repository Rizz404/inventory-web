import { Check, LoaderCircle, TriangleAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'

/** Inline result of a live uniqueness check, announced politely. */
export function UniqueHint({ taken, pending, checked }: { taken: boolean; pending: boolean; checked: boolean }) {
  const { t } = useTranslation()
  return (
    <span aria-live="polite" className="mt-1 flex min-h-5 items-center gap-1 text-xs">
      {pending ? (
        <span className="inline-flex items-center gap-1 text-ink-2">
          <LoaderCircle size={12} className="animate-spin" aria-hidden />
          {t('form.checking')}
        </span>
      ) : taken ? (
        <span className="inline-flex items-center gap-1 font-medium text-danger">
          <TriangleAlert size={12} aria-hidden />
          {t('form.taken')}
        </span>
      ) : checked ? (
        <span className="inline-flex items-center gap-1 text-ledger">
          <Check size={12} aria-hidden />
          {t('form.available')}
        </span>
      ) : null}
    </span>
  )
}
