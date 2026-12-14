import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { LoaderCircle, Printer } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ASSET_STATUSES as STATUSES, CONDITIONS } from '@/api/enums'
import { api } from '@/api/resources'
import { SORT } from '@/api/sort'
import type { AssetCondition, AssetFilters, AssetStatus, BulkDeleteResult } from '@/api/types'
import { useCan, useUser } from '@/auth'
import { AssetTable } from '@/components/AssetTable'
import { BulkBar } from '@/components/DataTable'
import { BulkDeleteButton, DeleteResult, DeleteRowButton } from '@/components/DeleteActions'
import { ExportMenu } from '@/components/ExportMenu'
import { FilterSelect, ListToolbar } from '@/components/ListToolbar'
import { ImportButton } from '@/components/ImportButton'
import { InsightsLink } from '@/components/InsightsLink'
import { PageHeader } from '@/components/PageHeader'
import { NewButton } from '@/components/RowButtons'
import { AssetForm } from '@/features/assets/AssetForm'
import { saveExport } from '@/lib/download'
import { useErrorMessage } from '@/lib/errors'
import { exportBody, parseList, pick, str, type ListSearch } from '@/lib/list'
import { useCategoryOptions, useLocationOptions, useUserOptions } from '@/lib/options'
import { useFacetCounts, withCount } from '@/lib/facets'
import { useSelection } from '@/lib/selection'

interface AssetSearch extends ListSearch {
  status?: AssetStatus
  condition?: AssetCondition
  categoryId?: string
  locationId?: string
  assignedTo?: string
  brand?: string
  model?: string
  /** Employee view: only assets assigned to me. */
  mine?: boolean
}

export const Route = createFileRoute('/_app/assets/')({
  validateSearch: (s: Record<string, unknown>): AssetSearch => ({
    ...parseList(s, SORT.assets),
    status: pick(STATUSES, s.status),
    condition: pick(CONDITIONS, s.condition),
    categoryId: str(s.categoryId),
    locationId: str(s.locationId),
    assignedTo: str(s.assignedTo),
    brand: str(s.brand),
    model: str(s.model),
    mine: s.mine === true || s.mine === 'true' ? true : undefined,
  }),
  component: AssetsPage,
})

function AssetsPage() {
  const { t } = useTranslation()
  const me = useUser()!
  const can = useCan()
  const s = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const set = (patch: Partial<AssetSearch>) => navigate({ search: (prev) => ({ ...prev, page: undefined, ...patch }) })
  const selection = useSelection()
  const [deleted, setDeleted] = useState<BulkDeleteResult | null>(null)
  const [creating, setCreating] = useState(false)
  const categories = useCategoryOptions()
  const locations = useLocationOptions()
  const users = useUserOptions()

  // "My assets" is a UI filter, not a security boundary (backend gap B1).
  const filters: AssetFilters = {
    status: s.status,
    condition: s.condition,
    categoryId: s.categoryId,
    locationId: s.locationId,
    assignedTo: s.mine ? me.id : s.assignedTo,
    brand: s.brand,
    model: s.model,
  }
  const filtered = !!(s.search || s.status || s.condition || s.categoryId || s.locationId || s.assignedTo || s.brand || s.model || s.mine)
  const base = { search: s.search, ...filters }
  const statusCount = useFacetCounts('assets', 'status', STATUSES, base, (q) => api.assets.count(q))
  const conditionCount = useFacetCounts('assets', 'condition', CONDITIONS, base, (q) => api.assets.count(q))
  const canDelete = can('assets.delete')
  const ids = [...selection.ids]

  return (
    <>
      <PageHeader
        title={s.mine ? t('nav.myAssets') : t('nav.allAssets')}
        actions={
          <>
          {can('assets.statistics') && <InsightsLink resource="assets" />}
          {can('assets.write') && <ImportButton kind="assets" />}
          {can('assets.write') && <NewButton onClick={() => setCreating(true)}>{t('assetForm.new')}</NewButton>}
          {can('assets.export') && (
            <>
              <LabelSheetButton search={s} filters={filters} />
              <ExportMenu
                prefix="asset_list"
                extra="datamatrix"
                run={(format, o) => api.assets.exportList({ ...exportBody(format, s, filters), ...o })}
              />
            </>
          )}
          </>
        }
      />
      {creating && <AssetForm onClose={() => setCreating(false)} />}
      <ListToolbar
        search={s.search}
        onSearch={(search) => set({ search })}
        placeholder={t('assets.search')}
        filtered={filtered}
        onClear={() => navigate({ search: {} })}
      >
        <FilterSelect
          label={t('assets.scope')}
          anyLabel={t('nav.allAssets')}
          value={s.mine ? 'mine' : undefined}
          options={[{ value: 'mine', label: t('nav.myAssets') }]}
          onChange={(v) => set({ mine: v === 'mine' ? true : undefined, assignedTo: undefined })}
        />
        <FilterSelect
          label={t('assets.status')}
          anyLabel={t('assets.anyStatus')}
          value={s.status}
          options={STATUSES.map((v) => ({ value: v, label: withCount(t(`assetStatus.${v}`), statusCount(v)) }))}
          onChange={(status) => set({ status })}
        />
        <FilterSelect
          label={t('assets.condition')}
          anyLabel={t('assets.anyCondition')}
          value={s.condition}
          options={CONDITIONS.map((v) => ({ value: v, label: withCount(t(`condition.${v}`), conditionCount(v)) }))}
          onChange={(condition) => set({ condition })}
        />
        <FilterSelect label={t('assets.category')} anyLabel={t('assets.anyCategory')} value={s.categoryId} options={categories} onChange={(categoryId) => set({ categoryId })} />
        <FilterSelect label={t('assets.location')} anyLabel={t('assets.anyLocation')} value={s.locationId} options={locations} onChange={(locationId) => set({ locationId })} />
        {!s.mine && (
          <FilterSelect label={t('assets.holder')} anyLabel={t('assets.anyHolder')} value={s.assignedTo} options={users} onChange={(assignedTo) => set({ assignedTo })} />
        )}
        <TextFilter label={t('assets.brand')} value={s.brand} onChange={(brand) => set({ brand })} />
        <TextFilter label={t('assets.model')} value={s.model} onChange={(model) => set({ model })} />
      </ListToolbar>

      <DeleteResult result={deleted} />
      {canDelete && (
        <BulkBar count={ids.length} onClear={selection.clear}>
          <BulkDeleteButton
            ids={ids}
            resource="assets"
            noun={t('nouns.assets')}
            remove={(part) => api.assets.bulkDelete(part)}
            onDone={(r) => {
              setDeleted(r)
              selection.clear()
            }}
          />
        </BulkBar>
      )}

      <AssetTable
        search={s.search}
        filters={filters}
        page={s.page ?? 1}
        onPage={(page) => navigate({ search: (prev) => ({ ...prev, page: page > 1 ? page : undefined }) })}
        sort={{ sortBy: s.sortBy, sortOrder: s.sortOrder }}
        onSort={(sort) => set(sort)}
        selection={canDelete ? selection : undefined}
        actions={
          canDelete
            ? (a) => (
                <DeleteRowButton
                  label={a.assetTag}
                  resource="assets"
                  remove={() => api.assets.remove(a.id)}
                  onDone={() => selection.setMany([a.id], false)}
                />
              )
            : undefined
        }
      />
    </>
  )
}

/** Brand/model "contains" filters submit on Enter. */
function TextFilter({ label, value, onChange }: { label: string; value?: string; onChange: (v: string | undefined) => void }) {
  return (
    <input
      key={value}
      type="search"
      className="field w-32"
      aria-label={label}
      placeholder={label}
      defaultValue={value}
      onKeyDown={(e) => {
        if (e.key === 'Enter') onChange(str(e.currentTarget.value))
      }}
      onBlur={(e) => str(e.currentTarget.value) !== value && onChange(str(e.currentTarget.value))}
    />
  )
}

/** PDF sheet of Data Matrix labels for the current filter (`/assets/export/datamatrix`). */
function LabelSheetButton({ search, filters }: { search: AssetSearch; filters: AssetFilters }) {
  const { t } = useTranslation()
  const message = useErrorMessage()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  return (
    <span className="sm:relative">
      <button
        type="button"
        className="btn"
        title={t('export.labelsHint')}
        disabled={busy}
        onClick={async () => {
          setBusy(true)
          setError(null)
          try {
            const { format: _format, ...body } = exportBody('pdf', search, filters)
            await saveExport(await api.assets.exportDataMatrix(body), 'asset_datamatrix', 'pdf')
          } catch (e) {
            setError(message(e))
          } finally {
            setBusy(false)
          }
        }}
      >
        {busy ? <LoaderCircle size={15} className="animate-spin" aria-hidden /> : <Printer size={15} aria-hidden />}
        {t('export.labels')}
      </button>
      {error && (
        <span role="alert" className="z-20 mt-1 block rounded-md bg-danger-tint px-3 py-2 text-sm text-danger max-sm:fixed max-sm:inset-x-4 sm:absolute sm:right-0 sm:w-64">
          {error}
        </span>
      )}
    </span>
  )
}
