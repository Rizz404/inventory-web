import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { api } from '@/api/resources'
import type { AssetFilters } from '@/api/types'
import { formatDate, warrantyState } from '@/format'
import { ConditionChip, StatusChip } from './Chip'
import { Pagination } from './Pagination'
import { ErrorPanel, Loading } from './QueryState'

export const PAGE_SIZE = 20

/** Server-paginated asset list; filters and page live in the caller (usually the URL). */
export function AssetTable({
  search,
  filters,
  page,
  onPage,
}: {
  search?: string
  filters: AssetFilters
  page: number
  onPage: (page: number) => void
}) {
  const { t } = useTranslation()
  const query = { search, ...filters, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE }
  const q = useQuery({
    queryKey: ['assets', 'list', query],
    queryFn: () => api.assets.list(query),
    placeholderData: (prev) => prev,
  })

  if (q.isPending) return <Loading />
  if (q.isError) return <ErrorPanel error={q.error} onRetry={() => q.refetch()} />

  const rows = q.data.data
  return (
    <div className={`space-y-3 transition-opacity ${q.isPlaceholderData ? 'opacity-60' : ''}`}>
      <div className="panel overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-rule text-ink-2">
            <tr>
              <th scope="col" className="px-4 py-2.5 font-medium">{t('assets.asset')}</th>
              <th scope="col" className="hidden px-4 py-2.5 font-medium md:table-cell">{t('assets.location')}</th>
              <th scope="col" className="hidden px-4 py-2.5 font-medium lg:table-cell">{t('assets.holder')}</th>
              <th scope="col" className="px-4 py-2.5 font-medium">{t('assets.status')}</th>
              <th scope="col" className="hidden px-4 py-2.5 font-medium sm:table-cell">{t('assets.condition')}</th>
              <th scope="col" className="hidden px-4 py-2.5 font-medium xl:table-cell">{t('assets.warrantyEnd')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-rule">
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-ink-2">
                  {t('assets.empty')}
                </td>
              </tr>
            )}
            {rows.map((a) => {
              const w = warrantyState(a.warrantyEnd)
              return (
                <tr key={a.id} className="hover:bg-paper">
                  <td className="max-w-80 px-4 py-2.5">
                    <Link to="/assets/$id" params={{ id: a.id }} className="code font-bold hover:underline">
                      {a.assetTag}
                    </Link>
                    <span className="block truncate">{a.assetName}</span>
                    <span className="block truncate text-xs text-ink-2">{a.category?.categoryName}</span>
                  </td>
                  <td className="hidden px-4 py-2.5 md:table-cell">
                    {a.location ? (
                      <>
                        <span className="block">{a.location.locationName}</span>
                        <span className="code text-xs text-ink-2">{a.location.locationCode}</span>
                      </>
                    ) : (
                      <span className="text-ink-3">{t('common.none')}</span>
                    )}
                  </td>
                  <td className="hidden px-4 py-2.5 lg:table-cell">
                    {a.assignedTo?.fullName ?? <span className="text-ink-3">{t('assets.unassigned')}</span>}
                  </td>
                  <td className="px-4 py-2.5">
                    <StatusChip value={a.status} />
                  </td>
                  <td className="hidden px-4 py-2.5 sm:table-cell">
                    <ConditionChip value={a.condition} />
                  </td>
                  <td className="hidden px-4 py-2.5 tabular-nums xl:table-cell">
                    <span className={w === 'expiring' ? 'font-semibold text-sticker-ink' : w === 'expired' ? 'text-ink-3' : ''}>
                      {formatDate(a.warrantyEnd) ?? t('common.none')}
                    </span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <Pagination info={q.data.pagination} onPage={onPage} />
    </div>
  )
}
