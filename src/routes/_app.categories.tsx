import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '@/api/resources'
import { SORT } from '@/api/sort'
import type { Category } from '@/api/types'
import { requireRole, useCan } from '@/auth'
import { DataTable, type Column } from '@/components/DataTable'
import { FilterSelect, ListToolbar } from '@/components/ListToolbar'
import { ImportButton } from '@/components/ImportButton'
import { InsightsLink } from '@/components/InsightsLink'
import { PageHeader } from '@/components/PageHeader'
import { EditRowButton, NewButton } from '@/components/RowButtons'
import { WithDetail } from '@/components/WithDetail'
import { CategoryForm } from '@/features/categories/CategoryForm'
import { Empty } from '@/components/QueryState'
import { formatDate } from '@/format'
import { bool, parseList, str, toQuery, type ListSearch } from '@/lib/list'
import { useCategoryOptions } from '@/lib/options'
import { useListDelete } from '@/lib/useListDelete'

const PAGE_SIZE = 20

interface CategorySearch extends ListSearch {
  parentId?: string
  hasParent?: boolean
}

export const Route = createFileRoute('/_app/categories')({
  beforeLoad: requireRole('categories.view'),
  validateSearch: (s: Record<string, unknown>): CategorySearch => ({
    ...parseList(s, SORT.categories),
    parentId: str(s.parentId),
    hasParent: bool(s.hasParent),
  }),
  component: CategoriesPage,
})

function CategoriesPage() {
  const { t } = useTranslation()
  const s = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const set = (patch: Partial<CategorySearch>) => navigate({ search: (prev) => ({ ...prev, page: undefined, ...patch }) })
  const parents = useCategoryOptions({ hasParent: false })
  const can = useCan()
  const canWrite = can('categories.write')
  const [editing, setEditing] = useState<Category | 'new' | null>(null)
  const del = useListDelete({
    resource: 'categories',
    enabled: can('categories.delete'),
    bulkDelete: (ids) => api.categories.bulkDelete(ids),
    remove: (id) => api.categories.remove(id),
  })

  const query = { ...toQuery(s, PAGE_SIZE), parentId: s.parentId, hasParent: s.hasParent }
  const q = useQuery({
    queryKey: ['categories', 'list', query],
    queryFn: () => api.categories.list(query),
    placeholderData: keepPreviousData,
  })

  const columns: Column<Category>[] = [
    {
      key: 'category',
      header: t('categories.category'),
      sort: 'categoryCode',
      cell: (c) => (
        <span className="flex items-center gap-3">
          <Thumb category={c} />
          <span className="min-w-0">
            <span className="code block font-bold">{c.categoryCode}</span>
            <span className="block truncate">{c.categoryName}</span>
          </span>
        </span>
      ),
    },
    {
      key: 'parent',
      header: t('categories.parent'),
      className: 'hidden md:table-cell',
      cell: (c) =>
        c.parent ? (
          <>
            <span className="block">{c.parent.categoryName}</span>
            <span className="code text-xs text-ink-2">{c.parent.categoryCode}</span>
          </>
        ) : (
          <span className="text-ink-3">{t('categories.topLevel')}</span>
        ),
    },
    {
      key: 'description',
      header: t('categories.description'),
      className: 'hidden max-w-96 lg:table-cell',
      cell: (c) => <span className="line-clamp-2 text-ink-2">{c.description ?? t('common.none')}</span>,
    },
    {
      key: 'created',
      header: t('categories.created'),
      sort: 'createdAt',
      className: 'hidden xl:table-cell tabular-nums',
      cell: (c) => formatDate(c.createdAt),
    },
  ]

  return (
    <>
      <PageHeader title={t('nav.categories')} actions={
          <>
            <InsightsLink resource="categories" />
            {canWrite && <ImportButton kind="categories" />}
            {canWrite && <NewButton onClick={() => setEditing('new')}>{t('categoryForm.new')}</NewButton>}
          </>
        } />
      {editing === 'new' && <CategoryForm onClose={() => setEditing(null)} />}
      {editing && editing !== 'new' && (
        <WithDetail item={editing} queryKey="categories" fetch={(id) => api.categories.get(id)} onClose={() => setEditing(null)}>
          {(c) => <CategoryForm category={c} onClose={() => setEditing(null)} />}
        </WithDetail>
      )}
      <ListToolbar
        search={s.search}
        onSearch={(search) => set({ search })}
        placeholder={t('categories.search')}
        filtered={!!(s.search || s.parentId || s.hasParent !== undefined)}
        onClear={() => navigate({ search: {} })}
      >
        <FilterSelect
          label={t('categories.level')}
          anyLabel={t('categories.anyLevel')}
          value={s.hasParent === undefined ? undefined : s.hasParent ? 'sub' : 'top'}
          options={[
            { value: 'top', label: t('categories.topLevel') },
            { value: 'sub', label: t('categories.subLevel') },
          ]}
          onChange={(v) => set({ hasParent: v === undefined ? undefined : v === 'sub', parentId: undefined })}
        />
        <FilterSelect
          label={t('categories.parent')}
          anyLabel={t('categories.anyParent')}
          value={s.parentId}
          options={parents}
          onChange={(parentId) => set({ parentId, hasParent: undefined })}
        />
      </ListToolbar>
      {del.banner}
      {del.bar}
      <DataTable
        label={t('nav.categories')}
        query={q}
        columns={columns}
        sort={s}
        onSort={(sort) => set(sort)}
        onPage={(page) => navigate({ search: (prev) => ({ ...prev, page: page > 1 ? page : undefined }) })}
        selection={del.selection}
        actions={(c) => (
          <>
            {canWrite && <EditRowButton label={t('categoryForm.edit', { code: c.categoryCode })} onClick={() => setEditing(c)} />}
            {del.row(c.id, c.categoryCode)}
          </>
        )}
        empty={<Empty title={t('categories.empty')} />}
        card={(c) => (
          <span className="flex items-center gap-3">
            <Thumb category={c} />
            <span className="min-w-0">
              <span className="code block font-bold">{c.categoryCode}</span>
              <span className="block truncate">{c.categoryName}</span>
              {c.parent && <span className="block truncate text-xs text-ink-2">{c.parent.categoryName}</span>}
            </span>
          </span>
        )}
      />
    </>
  )
}

function Thumb({ category: c }: { category: Category }) {
  return c.imageUrl ? (
    <img src={c.imageUrl} alt="" loading="lazy" className="size-10 shrink-0 rounded-sm border border-rule object-cover" />
  ) : (
    <span aria-hidden className="code grid size-10 shrink-0 place-items-center rounded-sm border border-dashed border-rule-strong text-xs text-ink-3">
      {c.categoryCode.slice(0, 3)}
    </span>
  )
}
