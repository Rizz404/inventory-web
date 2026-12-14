import { useRef } from 'react'

/**
 * Segmented tab list (WAI-ARIA tabs pattern with arrow-key roving focus). The panel is rendered by
 * the caller with `role="tabpanel"` and `aria-labelledby={`${id}-${value}`}`.
 */
export function Tabs<T extends string>({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string
  label: string
  value: T
  options: readonly { value: T; label: string }[]
  onChange: (v: T) => void
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const index = options.findIndex((o) => o.value === value)

  function go(next: number) {
    onChange(options[next].value)
    refs.current[next]?.focus()
  }
  const move = (delta: number) => go((index + delta + options.length) % options.length)

  return (
    <div role="tablist" aria-label={label} className="mb-4 inline-flex max-w-full overflow-x-auto rounded-md border border-rule-strong bg-label p-0.5">
      {options.map((o, i) => {
        const selected = o.value === value
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[i] = el
            }}
            id={`${id}-${o.value}`}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={`${id}-panel`}
            tabIndex={selected ? 0 : -1}
            className={`h-8 rounded-[4px] px-3 text-sm font-medium ${selected ? 'bg-ink text-paper' : 'text-ink-2 hover:text-ink'}`}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') move(1)
              else if (e.key === 'ArrowLeft') move(-1)
              else if (e.key === 'Home') go(0)
              else if (e.key === 'End') go(options.length - 1)
              else return
              e.preventDefault()
            }}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
