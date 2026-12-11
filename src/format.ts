import i18n from '@/i18n'

const DAY = 86_400_000

export function formatDate(iso: string | null | undefined, style: 'medium' | 'short' = 'medium') {
  if (!iso) return null
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? null : new Intl.DateTimeFormat(i18n.language, { dateStyle: style }).format(d)
}

export function formatDateTime(iso: string) {
  return new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso))
}

// shortcut: the API stores prices without a currency, so amounts render as plain numbers; add the symbol when the backend exposes one.
export function formatAmount(n: number | null | undefined) {
  return n == null ? null : new Intl.NumberFormat(i18n.language, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)
}

export function formatNumber(n: number) {
  return new Intl.NumberFormat(i18n.language).format(n)
}

/** 'expired' | 'expiring' (within 30 days) | null */
export function warrantyState(iso: string | null, now = Date.now()) {
  if (!iso) return null
  const left = new Date(iso).getTime() - now
  return left < 0 ? 'expired' : left <= 30 * DAY ? 'expiring' : null
}
