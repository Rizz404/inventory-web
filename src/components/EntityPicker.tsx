import { useQuery } from '@tanstack/react-query'
import { Check, ChevronsUpDown, LoaderCircle, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '@/api/resources'

export type EntityKind = 'asset' | 'user' | 'category' | 'location'

interface Item {
  id: string
  label: string
  sub?: string
  code?: string
}

// Search-backed fetchers per entity (FND-4); each returns at most 20 matches.
const SOURCES: Record<EntityKind, { search: (q: string) => Promise<Item[]>; get: (id: string) => Promise<Item> }> = {
  asset: {
    search: async (q) =>
      ((await api.assets.list({ search: q || undefined, limit: 20, sortBy: 'assetTag', sortOrder: 'asc' })).data ?? []).map((a) => ({
        id: a.id,
        code: a.assetTag,
        label: a.assetName,
        sub: [a.location?.locationName, a.assignedTo?.fullName].filter(Boolean).join(' · '),
      })),
    get: async (id) => {
      const a = (await api.assets.get(id)).data
      return { id: a.id, code: a.assetTag, label: a.assetName }
    },
  },
  user: {
    search: async (q) =>
      ((await api.users.list({ search: q || undefined, limit: 20, isActive: true, sortBy: 'fullName', sortOrder: 'asc' })).data ?? []).map((u) => ({
        id: u.id,
        label: u.fullName,
        sub: u.employeeId ?? `@${u.name}`,
      })),
    get: async (id) => {
      const u = (await api.users.get(id)).data
      return { id: u.id, label: u.fullName, sub: `@${u.name}` }
    },
  },
  category: {
    search: async (q) =>
      ((await api.categories.list({ search: q || undefined, limit: 20, sortBy: 'categoryName', sortOrder: 'asc' })).data ?? []).map((c) => ({
        id: c.id,
        code: c.categoryCode,
        label: c.categoryName,
        sub: c.parent?.categoryName,
      })),
    get: async (id) => {
      const c = (await api.categories.get(id)).data
      return { id: c.id, code: c.categoryCode, label: c.categoryName }
    },
  },
  location: {
    search: async (q) =>
      ((await api.locations.list({ search: q || undefined, limit: 20, sortBy: 'locationName', sortOrder: 'asc' })).data ?? []).map((l) => ({
        id: l.id,
        code: l.locationCode,
        label: l.locationName,
        sub: [l.building, l.floor].filter(Boolean).join(' · '),
      })),
    get: async (id) => {
      const l = (await api.locations.get(id)).data
      return { id: l.id, code: l.locationCode, label: l.locationName }
    },
  },
}

/**
 * Accessible combobox (WAI-ARIA 1.2 pattern) backed by the entity's search endpoint.
 * Value is the entity id; `exclude` hides ids (e.g. a category's own id when picking its parent).
 */
export function EntityPicker({
  kind,
  value,
  onChange,
  label,
  placeholder,
  error,
  hint,
  required,
  exclude = [],
  disabled,
}: {
  kind: EntityKind
  value: string | undefined
  onChange: (id: string | undefined) => void
  label: string
  placeholder?: string
  error?: string
  hint?: string
  required?: boolean
  exclude?: string[]
  disabled?: boolean
}) {
  const { t } = useTranslation()
  const id = useId()
  const root = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)

  // Debounce typing into the search query.
  useEffect(() => {
    const h = setTimeout(() => setQuery(text.trim()), 250)
    return () => clearTimeout(h)
  }, [text])

  const results = useQuery({
    queryKey: [kind === 'asset' ? 'assets' : kind === 'user' ? 'users' : kind === 'category' ? 'categories' : 'locations', 'picker', query],
    queryFn: () => SOURCES[kind].search(query),
    enabled: open,
    staleTime: 30_000,
  })
  const selected = useQuery({
    queryKey: [kind === 'asset' ? 'assets' : kind === 'user' ? 'users' : kind === 'category' ? 'categories' : 'locations', 'picked', value],
    queryFn: () => SOURCES[kind].get(value!),
    enabled: !!value,
    staleTime: 5 * 60_000,
  })

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])

  const items = (results.data ?? []).filter((i) => !exclude.includes(i.id))
  const shown = selected.data && value ? `${selected.data.code ? `${selected.data.code} · ` : ''}${selected.data.label}` : ''

  function pick(item: Item) {
    onChange(item.id)
    setOpen(false)
    setText('')
    input.current?.focus()
  }

  return (
    <div ref={root} className="relative">
      <label htmlFor={`${id}-input`} className="mb-1.5 block text-sm font-medium">
        {label}
        {required && <span aria-hidden> *</span>}
      </label>
      <div className="relative">
        <input
          ref={input}
          id={`${id}-input`}
          role="combobox"
          aria-expanded={open}
          aria-controls={open ? `${id}-list` : undefined}
          aria-autocomplete="list"
          aria-activedescendant={open && items[active] ? `${id}-opt-${active}` : undefined}
          aria-invalid={error ? true : undefined}
          aria-required={required || undefined}
          aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined}
          className="field pr-16"
          autoComplete="off"
          disabled={disabled}
          placeholder={shown || placeholder || t('form.searchPlaceholder')}
          value={open ? text : shown}
          onFocus={() => {
            setOpen(true)
            setActive(0)
          }}
          onChange={(e) => {
            setText(e.target.value)
            setOpen(true)
            setActive(0)
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              setOpen(true)
              setActive((a) => Math.max(0, Math.min(a + 1, items.length - 1)))
            } else if (e.key === 'ArrowUp') {
              e.preventDefault()
              setActive((a) => Math.max(a - 1, 0))
            } else if (e.key === 'Enter' && open && items[active]) {
              e.preventDefault()
              pick(items[active])
            } else if (e.key === 'Escape' && open) {
              // Close only the list; the surrounding <dialog> must not receive this Escape.
              e.preventDefault()
              e.stopPropagation()
              setOpen(false)
              setText('')
            } else if (e.key === 'Tab') setOpen(false)
          }}
        />
        <span className="absolute inset-y-0 right-1 flex items-center gap-0.5">
          {value && !disabled && !required && (
            <button
              type="button"
              className="btn btn-ghost h-7 w-7 px-0"
              aria-label={t('form.clearChoice', { label })}
              onClick={() => {
                onChange(undefined)
                input.current?.focus()
              }}
            >
              <X size={14} />
            </button>
          )}
          <ChevronsUpDown size={14} className="pointer-events-none mr-1.5 text-ink-3" aria-hidden />
        </span>
      </div>
      <span role="status" className="sr-only">
        {open && !results.isPending ? (items.length ? t('form.matches', { count: items.length }) : t('form.noMatches')) : ''}
      </span>
      {open && (
        <ul
          id={`${id}-list`}
          role="listbox"
          aria-label={label}
          className="absolute z-30 mt-1 max-h-64 w-full overflow-y-auto rounded-md border border-rule bg-label py-1 shadow-[var(--shadow-label)]"
        >
          {results.isPending ? (
            <li role="presentation" className="flex items-center gap-2 px-3 py-2 text-sm text-ink-2">
              <LoaderCircle size={14} className="animate-spin" aria-hidden />
              {t('common.loading')}
            </li>
          ) : items.length === 0 ? (
            <li role="presentation" className="px-3 py-2 text-sm text-ink-2">
              {t('form.noMatches')}
            </li>
          ) : (
            items.map((item, i) => (
              <li
                key={item.id}
                id={`${id}-opt-${i}`}
                role="option"
                aria-selected={item.id === value}
                className={`flex cursor-pointer items-start gap-2 px-3 py-2 text-sm ${i === active ? 'bg-kraft-100' : ''}`}
                ref={(el) => {
                  if (i === active && el) el.scrollIntoView({ block: 'nearest' })
                }}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(item)}
              >
                <Check size={14} className={`mt-0.5 shrink-0 ${item.id === value ? '' : 'invisible'}`} aria-hidden />
                <span className="min-w-0">
                  <span className="block truncate">
                    {item.code && <span className="code mr-1.5 font-bold">{item.code}</span>}
                    {item.label}
                  </span>
                  {item.sub && <span className="block truncate text-xs text-ink-2">{item.sub}</span>}
                </span>
              </li>
            ))
          )}
        </ul>
      )}
      {error ? (
        <p id={`${id}-err`} className="mt-1 text-sm text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1 text-sm text-ink-2">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
