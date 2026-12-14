import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '@/api/resources'
import type { Asset, AssetFilters } from '@/api/types'
import { formatDate, warrantyState } from '@/format'
import { ConditionChip, StatusChip } from './Chip'
import type { Selection } from '@/lib/selection'
import { DataTable, type Column, type SortState } from './DataTable'
import { Empty } from './QueryState'

const PAGE_SIZE = 20

/** Server-paginated asset list; filters, sort and page live in the caller (usually the URL). */
export function AssetTable({
  search,
  filters,
  page,
  onPage,
  sort,
  onSort,
  selection,
  emptyHint,
  actions,
}: {
  search?: string
  filters: AssetFilters
  page: number
  onPage: (page: number) => void
  sort?: SortState
  onSort?: (s: SortState) => void
  selection?: Selection
  emptyHint?: string
  actions?: (asset: Asset) => ReactNode
}) {
  const { t } = useTranslation()
  const query = {
    search,
    ...filters,
    sortBy: sort?.sortBy,
    sortOrder: sort?.sortBy ? (sort.sortOrder ?? 'asc') : undefined,
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  }
  const q = useQuery({
    queryKey: ['assets', 'list', query],
    queryFn: () => api.assets.list(query),
    placeholderData: keepPreviousData,
  })

  const columns: Column<Asset>[] = [
    {
      key: 'asset',
      header: t('assets.asset'),
      sort: 'assetTag',
      className: 'max-w-80',
      cell: (a) => (
        <>
          <Link to="/assets/$id" params={{ id: a.id }} className="code font-bold hover:underline">
            {a.assetTag}
          </Link>
          <span className="block truncate">{a.assetName}</span>
          <span className="block truncate text-xs text-ink-2">{a.category?.categoryName}</span>
        </>
      ),
    },
    {
      key: 'location',
      header: t('assets.location'),
      className: 'hidden md:table-cell',
      cell: (a) =>
        a.location ? (
          <>
            <span className="block">{a.location.locationName}</span>
            <span className="code text-xs text-ink-2">{a.location.locationCode}</span>
          </>
        ) : (
          <span className="text-ink-3">{t('common.none')}</span>
        ),
    },
    {
      key: 'holder',
      header: t('assets.holder'),
      className: 'hidden lg:table-cell',
      cell: (a) => a.assignedTo?.fullName ?? <span className="text-ink-3">{t('assets.unassigned')}</span>,
    },
    { key: 'status', header: t('assets.status'), sort: 'status', cell: (a) => <StatusChip value={a.status} /> },
    {
      key: 'condition',
      header: t('assets.condition'),
      sort: 'condition',
      className: 'hidden sm:table-cell',
      cell: (a) => <ConditionChip value={a.condition} />,
    },
    {
      key: 'warranty',
      header: t('assets.warrantyEnd'),
      sort: 'warrantyEnd',
      className: 'hidden tabular-nums xl:table-cell',
      cell: (a) => {
        const w = warrantyState(a.warrantyEnd)
        return (
          <span className={w === 'expiring' ? 'font-semibold text-sticker-ink' : w === 'expired' ? 'text-ink-3' : ''}>
            {formatDate(a.warrantyEnd) ?? t('common.none')}
          </span>
        )
      },
    },
  ]

  return (
    <DataTable
      label={t('nav.allAssets')}
      query={q}
      columns={columns}
      sort={sort}
      onSort={onSort}
      onPage={onPage}
      selection={selection}
      actions={actions}
      empty={<Empty title={t('assets.empty')} hint={emptyHint} />}
      card={(a) => (
        <>
          <p className="flex items-center justify-between gap-2">
            <Link to="/assets/$id" params={{ id: a.id }} className="code font-bold hover:underline">
              {a.assetTag}
            </Link>
            <StatusChip value={a.status} />
          </p>
          <p className="truncate">{a.assetName}</p>
          <p className="truncate text-xs text-ink-2">
            {[a.location?.locationName, a.assignedTo?.fullName].filter(Boolean).join(' · ') || a.category?.categoryName}
          </p>
        </>
      )}
    />
  )
}
