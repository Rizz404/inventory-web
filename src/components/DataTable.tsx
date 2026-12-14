import type { UseQueryResult } from '@tanstack/react-query'
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { ApiOffset } from '@/api/types'
import { nextSort, type SortState } from '@/lib/list'
import type { Selection } from '@/lib/selection'
import { Pagination } from './Pagination'
import { ErrorPanel, Skeleton } from './QueryState'

export interface Column<T> {
  key: string
  header: ReactNode
  cell: (row: T) => ReactNode
  /** Backend sort field (camelCase, whitelisted). Omit for unsortable columns. */
  sort?: string
  /** Applied to both th and td, e.g. responsive `hidden md:table-cell`. */
  className?: string
}

export type { SortState }

/**
 * Server-paginated table: whitelisted sort headers, optional row selection, offset paging, and
 * skeleton / empty / error / forbidden states. On phones rows collapse to `card` when given.
 */
export function DataTable<T extends { id: string }>({
  query,
  columns,
  sort,
  onSort,
  onPage,
  selection,
  empty,
  card,
  label,
  actions,
}: {
  query: UseQueryResult<ApiOffset<T>>
  columns: Column<T>[]
  sort?: SortState
  onSort?: (next: SortState) => void
  onPage: (page: number) => void
  selection?: Selection
  empty: ReactNode
  card?: (row: T) => ReactNode
  label: string
  /** Per-row actions (edit, delete) in a trailing column and at the end of each phone card. */
  actions?: (row: T) => ReactNode
}) {
  const { t } = useTranslation()

  if (query.isPending) return <Skeleton />
  if (query.isError) return <ErrorPanel error={query.error} onRetry={() => query.refetch()} />

  const rows = query.data.data ?? []
  const pageIds = rows.map((r) => r.id)
  const allOn = selection && rows.length > 0 && pageIds.every((id) => selection.ids.has(id))
  const someOn = selection && !allOn && pageIds.some((id) => selection.ids.has(id))

  return (
    <div className={`space-y-3 transition-opacity ${query.isPlaceholderData ? 'opacity-60' : ''}`}>
      {rows.length === 0 ? (
        <div className="panel">{empty}</div>
      ) : (
        <>
          {card && (
            <ul className="panel divide-y divide-rule sm:hidden" aria-label={label}>
              {rows.map((r) => (
                <li key={r.id} className="flex gap-3 px-4 py-3">
                  {selection && <RowCheck row={r} selection={selection} />}
                  <div className="min-w-0 flex-1">{card(r)}</div>
                  {actions && <div className="flex shrink-0 items-start gap-1">{actions(r)}</div>}
                </li>
              ))}
            </ul>
          )}
          <div className={`panel overflow-x-auto ${card ? 'max-sm:hidden' : ''}`}>
            <table className="w-full text-left text-sm">
              <caption className="sr-only">{label}</caption>
              <thead className="border-b border-rule text-ink-2">
                <tr>
                  {selection && (
                    <th scope="col" className="w-10 px-4 py-2.5">
                      <input
                        type="checkbox"
                        className="size-4 accent-ink"
                        aria-label={t('table.selectPage')}
                        checked={!!allOn}
                        ref={(el) => {
                          if (el) el.indeterminate = !!someOn
                        }}
                        onChange={(e) => selection.setMany(pageIds, e.target.checked)}
                      />
                    </th>
                  )}
                  {columns.map((c) => (
                    <SortHeader key={c.key} column={c} sort={sort} onSort={onSort} />
                  ))}
                  {actions && (
                    <th scope="col" className="w-px px-4 py-2.5">
                      <span className="sr-only">{t('table.actions')}</span>
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {rows.map((r) => (
                  <tr key={r.id} className={selection?.ids.has(r.id) ? 'bg-kraft-100/60' : 'hover:bg-paper'}>
                    {selection && (
                      <td className="px-4 py-2.5">
                        <RowCheck row={r} selection={selection} />
                      </td>
                    )}
                    {columns.map((c) => (
                      <td key={c.key} className={`px-4 py-2.5 ${c.className ?? ''}`}>
                        {c.cell(r)}
                      </td>
                    ))}
                    {actions && (
                      <td className="px-4 py-1.5">
                        <div className="flex justify-end gap-1">{actions(r)}</div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      <Pagination info={query.data.pagination} onPage={onPage} />
    </div>
  )
}

function RowCheck<T extends { id: string }>({ row, selection }: { row: T; selection: Selection }) {
  const { t } = useTranslation()
  return (
    <input
      type="checkbox"
      className="mt-0.5 size-4 shrink-0 accent-ink"
      aria-label={t('table.selectRow')}
      checked={selection.ids.has(row.id)}
      onChange={() => selection.toggle(row.id)}
    />
  )
}

function SortHeader<T>({ column: c, sort, onSort }: { column: Column<T>; sort?: SortState; onSort?: (s: SortState) => void }) {
  const { t } = useTranslation()
  const active = !!c.sort && sort?.sortBy === c.sort
  const order = active ? (sort?.sortOrder ?? 'asc') : undefined
  const base = `px-4 py-2.5 font-medium ${c.className ?? ''}`
  if (!c.sort || !onSort) {
    return (
      <th scope="col" className={base}>
        {c.header}
      </th>
    )
  }
  const next = nextSort(sort, c.sort)
  const Icon = !active ? ArrowUpDown : order === 'asc' ? ArrowUp : ArrowDown
  return (
    <th scope="col" className={base} aria-sort={active ? (order === 'asc' ? 'ascending' : 'descending') : undefined}>
      <button
        type="button"
        className="-mx-1 inline-flex items-center gap-1 rounded-sm px-1 hover:text-ink"
        onClick={() => onSort(next)}
        title={t('table.sortBy')}
      >
        {c.header}
        <Icon size={13} aria-hidden className={active ? 'text-ink' : 'text-ink-3'} />
      </button>
    </th>
  )
}

/** Sticky bar shown while rows are selected; actions go in `children`. */
export function BulkBar({ count, onClear, children }: { count: number; onClear: () => void; children: ReactNode }) {
  const { t } = useTranslation()
  // The live region stays mounted so the first selection is announced too.
  const live = (
    <span role="status" aria-live="polite" className={count === 0 ? 'sr-only' : 'text-sm font-medium tabular-nums'}>
      {count > 0 ? t('table.selected', { count }) : ''}
    </span>
  )
  return (
    <div
      role="region"
      aria-label={t('table.bulkActions')}
      className={count === 0 ? 'contents' : 'sticky top-16 z-10 mb-3 flex flex-wrap items-center gap-2 rounded-md border border-ink bg-label px-3 py-2 shadow-[var(--shadow-label)]'}
    >
      {live}
      {count > 0 && (
        <>
      <button type="button" className="btn btn-ghost h-8" onClick={onClear}>
        {t('table.clearSelection')}
      </button>
      <span className="ml-auto flex flex-wrap gap-2">{children}</span>
        </>
      )}
    </div>
  )
}
