import { Search } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

/** Search box (submits on Enter) + filter controls + "Clear filters". Values live in the URL. */
export function ListToolbar({
  search,
  onSearch,
  placeholder,
  filtered,
  onClear,
  children,
}: {
  search?: string
  onSearch?: (value: string | undefined) => void
  placeholder?: string
  filtered: boolean
  onClear: () => void
  children?: ReactNode
}) {
  const { t } = useTranslation()
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      {onSearch && (
        <form
          role="search"
          className="relative w-full sm:w-72"
          onSubmit={(e) => {
            e.preventDefault()
            onSearch(String(new FormData(e.currentTarget).get('q') ?? '').trim() || undefined)
          }}
        >
          <Search size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-3" aria-hidden />
          <input
            key={search}
            name="q"
            type="search"
            defaultValue={search}
            placeholder={placeholder ?? t('table.search')}
            aria-label={placeholder ?? t('table.search')}
            className="field pl-9"
          />
        </form>
      )}
      {children}
      {filtered && (
        <button type="button" className="btn btn-ghost" onClick={onClear}>
          {t('assets.clear')}
        </button>
      )}
    </div>
  )
}

/** Labelled native select for enum and entity filters ("Any …" clears it). */
export function FilterSelect<T extends string>({
  label,
  anyLabel,
  value,
  options,
  onChange,
}: {
  label: string
  anyLabel: string
  value: T | undefined
  options: readonly { value: T; label: string }[]
  onChange: (v: T | undefined) => void
}) {
  return (
    <select
      aria-label={label}
      className="field w-auto max-w-56"
      value={value ?? ''}
      onChange={(e) => onChange((e.target.value || undefined) as T | undefined)}
    >
      <option value="">{anyLabel}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  )
}

/** A pair of date inputs (YYYY-MM-DD) for range filters. */
export function DateRange({
  from,
  to,
  onChange,
}: {
  from?: string
  to?: string
  onChange: (range: { from?: string; to?: string }) => void
}) {
  const { t } = useTranslation()
  return (
    <span className="inline-flex max-w-full flex-wrap items-center gap-1.5">
      <input
        type="date"
        aria-label={t('table.dateFrom')}
        className="field w-auto"
        value={from ?? ''}
        max={to}
        onChange={(e) => onChange({ from: e.target.value || undefined, to })}
      />
      <span className="text-ink-3" aria-hidden>
        –
      </span>
      <input
        type="date"
        aria-label={t('table.dateTo')}
        className="field w-auto"
        value={to ?? ''}
        min={from}
        onChange={(e) => onChange({ from, to: e.target.value || undefined })}
      />
    </span>
  )
}
