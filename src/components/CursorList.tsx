import type { UseInfiniteQueryResult, InfiniteData } from '@tanstack/react-query'
import { LoaderCircle } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ErrorPanel, Skeleton } from './QueryState'

/** Pages from a cursor endpoint, or a by-parent list without pagination metadata (backend gap B9). */
export interface Page<T> {
  data: T[]
  next?: string | number
}

/** Phone-feed list: renders every loaded page and offers "Load more" while the server has more. */
export function CursorList<T extends { id: string }>({
  query,
  item,
  empty,
  label,
  className = 'panel divide-y divide-rule',
}: {
  query: UseInfiniteQueryResult<InfiniteData<Page<T>>>
  item: (row: T) => ReactNode
  empty: ReactNode
  label: string
  className?: string
}) {
  const { t } = useTranslation()
  if (query.isPending) return <Skeleton rows={4} />
  if (query.isError) return <ErrorPanel error={query.error} onRetry={() => query.refetch()} />

  const rows = query.data.pages.flatMap((p) => p.data ?? [])
  if (rows.length === 0) return <div className="panel">{empty}</div>

  return (
    <div className="space-y-3">
      <ul className={className} aria-label={label}>
        {rows.map((r) => (
          <li key={r.id}>{item(r)}</li>
        ))}
      </ul>
      {query.hasNextPage && (
        <div className="flex justify-center">
          <button type="button" className="btn" disabled={query.isFetchingNextPage} onClick={() => query.fetchNextPage()}>
            {query.isFetchingNextPage && <LoaderCircle size={15} className="animate-spin" aria-hidden />}
            {t('table.loadMore')}
          </button>
        </div>
      )}
    </div>
  )
}
