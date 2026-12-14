import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Dialog } from './Dialog'
import { ErrorPanel, Loading } from './QueryState'

/**
 * List rows omit `translations`, so edit forms load the detail record first. Renders a small
 * dialog while loading or on error, then the form with the full entity.
 */
export function WithDetail<T extends { id: string }>({
  item,
  queryKey,
  fetch,
  onClose,
  children,
}: {
  item: T
  queryKey: string
  fetch: (id: string) => Promise<{ data: T }>
  onClose: () => void
  children: (detail: T) => ReactNode
}) {
  const { t } = useTranslation()
  const q = useQuery({ queryKey: [queryKey, 'detail', item.id], queryFn: () => fetch(item.id), select: (r) => r.data, staleTime: 0 })
  if (q.data) return <>{children(q.data)}</>
  return (
    <Dialog size="sm" title={t('common.loading')} onClose={onClose}>
      {q.isError ? <ErrorPanel error={q.error} onRetry={() => q.refetch()} /> : <Loading className="px-0" />}
    </Dialog>
  )
}
