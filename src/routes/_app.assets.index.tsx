import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { Search } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { AssetCondition, AssetStatus } from '@/api/types'
import { AssetTable } from '@/components/AssetTable'
import { PageHeader } from '@/components/PageHeader'

const STATUSES: AssetStatus[] = ['Active', 'Maintenance', 'Disposed', 'Lost']
const CONDITIONS: AssetCondition[] = ['Good', 'Fair', 'Poor', 'Damaged']

interface AssetSearch {
  search?: string
  status?: AssetStatus
  condition?: AssetCondition
  page?: number
}

const pick = <T extends string>(list: T[], v: unknown) => (list.includes(v as T) ? (v as T) : undefined)

export const Route = createFileRoute('/_app/assets/')({
  validateSearch: (s: Record<string, unknown>): AssetSearch => ({
    search: typeof s.search === 'string' && s.search ? s.search : undefined,
    status: pick(STATUSES, s.status),
    condition: pick(CONDITIONS, s.condition),
    page: Number(s.page) > 1 ? Math.floor(Number(s.page)) : undefined,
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
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <form
          role="search"
          className="relative w-full sm:w-72"
          onSubmit={(e) => {
            e.preventDefault()
            set({ search: String(new FormData(e.currentTarget).get('q') ?? '').trim() || undefined })
          }}
        >
          <Search size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-3" aria-hidden />
          <input
            key={s.search}
            name="q"
            type="search"
            defaultValue={s.search}
            placeholder={t('assets.search')}
            aria-label={t('assets.search')}
            className="field pl-9"
          />
        </form>
        <select
          aria-label={t('assets.status')}
          className="field w-auto"
          value={s.status ?? ''}
          onChange={(e) => set({ status: pick(STATUSES, e.target.value) })}
        >
          <option value="">{t('assets.anyStatus')}</option>
          {STATUSES.map((v) => (
            <option key={v} value={v}>
              {t(`assetStatus.${v}`)}
            </option>
          ))}
        </select>
        <select
          aria-label={t('assets.condition')}
          className="field w-auto"
          value={s.condition ?? ''}
          onChange={(e) => set({ condition: pick(CONDITIONS, e.target.value) })}
        >
          <option value="">{t('assets.anyCondition')}</option>
          {CONDITIONS.map((v) => (
            <option key={v} value={v}>
              {t(`condition.${v}`)}
            </option>
          ))}
        </select>
        {filtered && (
          <button type="button" className="btn btn-ghost" onClick={() => navigate({ search: {} })}>
            {t('assets.clear')}
          </button>
        )}
      </div>
      <AssetTable
        search={s.search}
        filters={{ status: s.status, condition: s.condition }}
        page={s.page ?? 1}
        onPage={(page) => navigate({ search: (prev) => ({ ...prev, page: page > 1 ? page : undefined }) })}
      />
    </>
  )
}
