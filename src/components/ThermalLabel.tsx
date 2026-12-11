import type { ReactNode } from 'react'

/** Printed asset label: Data Matrix block, OCR-B tag, name, meta lines, perforated tear edge. */
export function ThermalLabel({
  tag,
  name,
  matrix,
  meta,
  sticker,
  className = '',
}: {
  tag: string
  name: ReactNode
  /** Data Matrix image (or a placeholder) rendered in the square slot. */
  matrix: ReactNode
  meta?: ReactNode
  sticker?: ReactNode
  className?: string
}) {
  return (
    <div className={`perforated rounded-md bg-label p-4 text-ink shadow-[var(--shadow-label)] ${className}`}>
      <div className="flex gap-4">
        <div className="size-24 shrink-0">{matrix}</div>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-start justify-between gap-2">
            <p className="code text-lg leading-tight font-bold">{tag}</p>
            {sticker}
          </div>
          <p className="mt-1 leading-snug font-semibold">{name}</p>
          {meta && <div className="mt-auto pt-2 text-sm text-ink-2">{meta}</div>}
        </div>
      </div>
    </div>
  )
}

/** Deterministic Data Matrix look-alike for illustrations only; it does not encode anything. */
export function SampleMatrix({ seed }: { seed: string }) {
  const n = 14
  let h = [...seed].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)
  const cells: ReactNode[] = []
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      // L-shaped solid finder on left/bottom, alternating clock track on top/right.
      const finder = x === 0 || y === n - 1
      const clock = (y === 0 || x === n - 1) && (x + y) % 2 === 0
      h = (h * 1103515245 + 12345) >>> 0
      const data = x > 0 && y > 0 && x < n - 1 && y < n - 1 && (h >>> 16) % 2 === 0
      if (finder || clock || data) cells.push(<rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />)
    }
  }
  return (
    <svg viewBox={`-1 -1 ${n + 2} ${n + 2}`} className="size-full" fill="currentColor" shapeRendering="crispEdges" aria-hidden>
      {cells}
    </svg>
  )
}
