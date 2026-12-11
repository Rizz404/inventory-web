import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { OffsetInfo } from '@/api/types'

export function Pagination({ info, onPage }: { info: OffsetInfo; onPage: (page: number) => void }) {
  const { t } = useTranslation()
  if (info.total === 0) return null
  const from = (info.currentPage - 1) * info.perPage + 1
  const to = Math.min(info.currentPage * info.perPage, info.total)
  return (
    <nav aria-label={t('pagination.label')} className="flex items-center justify-between gap-3 text-sm text-ink-2">
      <span className="tabular-nums">{t('pagination.range', { from, to, total: info.total })}</span>
      <span className="flex gap-1">
        <button
          type="button"
          className="btn h-8 w-8 px-0"
          aria-label={t('pagination.prev')}
          disabled={!info.hasPrevPage}
          onClick={() => onPage(info.currentPage - 1)}
        >
          <ChevronLeft size={16} />
        </button>
        <button
          type="button"
          className="btn h-8 w-8 px-0"
          aria-label={t('pagination.next')}
          disabled={!info.hasNextPage}
          onClick={() => onPage(info.currentPage + 1)}
        >
          <ChevronRight size={16} />
        </button>
      </span>
    </nav>
  )
}
