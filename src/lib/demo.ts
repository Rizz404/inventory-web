import type { UserRole } from '@/api/types'

export interface DemoAccount {
  email: string
  role?: UserRole
  /** Only present when the accounts are intentionally public. */
  password?: string
}

const ROLES: UserRole[] = ['Admin', 'Staff', 'Employee']

/**
 * Parse `VITE_DEMO_ACCOUNTS`: comma-separated `email[:Role[:password]]`. Emails only by default;
 * passwords belong in the bundle only for intentionally public demo accounts.
 */
export function parseDemoAccounts(raw: string | undefined): DemoAccount[] {
  if (!raw) return []
  return raw
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean)
    .flatMap((entry) => {
      const [email, role, ...rest] = entry.split(':').map((p) => p.trim())
      if (!/^[^@\s]+@[^@\s]+$/.test(email)) return []
      const password = rest.join(':') || undefined
      return [{ email, role: ROLES.includes(role as UserRole) ? (role as UserRole) : undefined, password }]
    })
}
