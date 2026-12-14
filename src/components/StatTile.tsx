import { Link, type LinkProps } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { formatNumber } from '@/format'
import { StickerChip } from './Chip'

/** One figure in a tile row (`<dl>`); optional link into the filtered list it summarises. */
export function StatTile({
  label,
  value,
  hint,
  sticker,
  link,
}: {
  label: string
  value: number | string
  hint?: ReactNode
  sticker?: string
  link?: LinkProps
}) {
  const body = (
    <>
      <dt className="flex items-center justify-between gap-2 text-sm text-ink-2">
        {label}
        {sticker && <StickerChip>{sticker}</StickerChip>}
      </dt>
      <dd className="mt-2 text-3xl font-semibold tracking-tight tabular-nums">{typeof value === 'number' ? formatNumber(value) : value}</dd>
      {hint && <dd className="mt-1 text-sm text-ink-2">{hint}</dd>}
    </>
  )
  return link ? (
    <Link {...link} className="block p-4 hover:bg-paper sm:p-5">
      {body}
    </Link>
  ) : (
    <div className="p-4 sm:p-5">{body}</div>
  )
}

/** Panel holding 2–4 tiles with hairline dividers that reflow on phones. */
export function StatRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section aria-label={label}>
      <dl className="panel grid grid-cols-2 divide-rule [&>*]:border-rule max-lg:[&>*:nth-child(n+3)]:border-t lg:auto-cols-fr lg:grid-flow-col lg:divide-x [&>*:nth-child(even)]:border-l lg:[&>*:nth-child(even)]:border-l-0">
        {children}
      </dl>
    </section>
  )
}
