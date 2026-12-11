/** Brand mark: a tiny asset label (Data Matrix block + priority sticker). Same geometry as the favicon. */
export function LabelMark({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <rect x="3" y="6" width="26" height="20" rx="2" fill="#f7f7f4" stroke="#151515" strokeWidth="2" />
      <rect x="7" y="10" width="9" height="9" fill="#151515" />
      <rect x="9" y="12" width="2" height="2" fill="#f7f7f4" />
      <rect x="12" y="15" width="2" height="2" fill="#f7f7f4" />
      <rect x="19" y="10" width="6" height="3" fill="#ff5a1f" />
      <rect x="19" y="16" width="6" height="2" fill="#151515" />
      <rect x="7" y="21" width="18" height="1.5" fill="#151515" />
    </svg>
  )
}
