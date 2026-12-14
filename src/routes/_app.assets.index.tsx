import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import type { AssetCondition, AssetStatus } from '@/api/types'
import { SORT } from '@/api/sort'
import { AssetTable } from '@/components/AssetTable'
import { FilterSelect, ListToolbar } from '@/components/ListToolbar'
import { PageHeader } from '@/components/PageHeader'
import { parseList, pick, type ListSearch } from '@/lib/list'

const STATUSES: AssetStatus[] = ['Active', 'Maintenance', 'Disposed', 'Lost']
const CONDITIONS: AssetCondition[] = ['Good', 'Fair', 'Poor', 'Damaged']

interface AssetSearch extends ListSearch {
  status?: AssetStatus
  condition?: AssetCondition
}

export const Route = createFileRoute('/_app/assets/')({
  validateSearch: (s: Record<string, unknown>): AssetSearch => ({
    ...parseList(s, SORT.assets),
    status: pick(STATUSES, s.status),
    condition: pick(CONDITIONS, s.condition),
  }),
  component: AssetsPage,
})

function AssetsPage() {
  const { t } = useTranslation()
  const s = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  // Any filter change resets to page 1.
  const set = (patch: Partial<AssetSearch>) => navigate({ search: (prev) => ({ ...prev, page: undefined, ...patch }) })
  const filtered = !!(s.search || s.status || s.condition)

  return (
    <>
      <PageHeader title={t('nav.allAssets')} />
      <ListToolbar
        search={s.search}
        onSearch={(search) => set({ search })}
        placeholder={t('assets.search')}
        filtered={filtered}
        onClear={() => navigate({ search: {} })}
      >
        <FilterSelect
          label={t('assets.status')}
          anyLabel={t('assets.anyStatus')}
          value={s.status}
          options={STATUSES.map((v) => ({ value: v, label: t(`assetStatus.${v}`) }))}
          onChange={(status) => set({ status })}
        />
        <FilterSelect
          label={t('assets.condition')}
          anyLabel={t('assets.anyCondition')}
          value={s.condition}
          options={CONDITIONS.map((v) => ({ value: v, label: t(`condition.${v}`) }))}
          onChange={(condition) => set({ condition })}
        />
      </ListToolbar>
      <AssetTable
        search={s.search}
        filters={{ status: s.status, condition: s.condition }}
        page={s.page ?? 1}
        onPage={(page) => navigate({ search: (prev) => ({ ...prev, page: page > 1 ? page : undefined }) })}
        sort={{ sortBy: s.sortBy, sortOrder: s.sortOrder }}
        onSort={(sort) => set(sort)}
      />
    </>
  )
}
