import type { UserRole } from './api/types'

const ALL: readonly UserRole[] = ['Admin', 'Staff', 'Employee']
const OPS: readonly UserRole[] = ['Admin', 'Staff']
const ADMIN: readonly UserRole[] = ['Admin']

/**
 * Single source of truth for role gating, mirroring inventory-api's AuthorizeRole middleware
 * (PRD §7). `*.view` keys gate pages: the API lets every role read most resources (backend gap B1),
 * so pages are scoped to the roles whose jobs need them.
 */
export const PERMISSIONS = {
  'dashboard.ops': OPS,

  'assets.view': ALL,
  'assets.write': OPS,
  'assets.delete': OPS,
  'assets.export': OPS,
  'assets.statistics': OPS,

  'scan.use': ALL,
  'scanLogs.view': ADMIN,
  'scanLogs.delete': ADMIN,
  'scanLogs.export': OPS,

  'movements.view': OPS,
  'movements.write': OPS,
  'movements.delete': OPS,
  'movements.export': OPS,

  'maintenance.view': OPS,
  'maintenance.write': OPS,
  'maintenance.delete': OPS,
  'maintenance.export': OPS,

  'issues.view': ALL,
  'issues.create': ALL,
  'issues.triage': OPS,
  'issues.delete': OPS,
  'issues.export': OPS,
  'issues.import': OPS,

  'notifications.view': ALL,
  'notifications.manage': ADMIN,
  'notifications.statistics': OPS,

  'categories.view': ADMIN,
  'categories.write': ADMIN,
  'categories.delete': ADMIN,

  'locations.view': ADMIN,
  'locations.write': ADMIN,
  'locations.delete': ADMIN,

  'users.view': OPS,
  'users.write': ADMIN,
  'users.delete': ADMIN,
  'users.export': OPS,
  /** Contact fields (email, phone) are hidden from Employees (backend gap B2). */
  'users.contact': OPS,
} as const satisfies Record<string, readonly UserRole[]>

export type Permission = keyof typeof PERMISSIONS

export function can(role: UserRole | undefined | null, permission: Permission) {
  return !!role && (PERMISSIONS[permission] as readonly UserRole[]).includes(role)
}
