import { describe, expect, it } from 'vitest'
import { can, PERMISSIONS } from './permissions'

describe('permission table', () => {
  it('mirrors backend admin-only writes', () => {
    for (const p of ['categories.write', 'locations.write', 'users.write', 'notifications.manage', 'scanLogs.delete'] as const) {
      expect(PERMISSIONS[p]).toEqual(['Admin'])
    }
  })

  it('lets Admin and Staff run operations but not Employees', () => {
    for (const p of ['assets.write', 'movements.write', 'maintenance.write', 'issues.triage', 'assets.export'] as const) {
      expect(can('Admin', p)).toBe(true)
      expect(can('Staff', p)).toBe(true)
      expect(can('Employee', p)).toBe(false)
    }
  })

  it('lets every role report issues, scan and read notifications', () => {
    for (const role of ['Admin', 'Staff', 'Employee'] as const) {
      expect(can(role, 'issues.create')).toBe(true)
      expect(can(role, 'scan.use')).toBe(true)
      expect(can(role, 'notifications.view')).toBe(true)
    }
  })

  it('denies everything without a role', () => {
    expect(can(undefined, 'assets.view')).toBe(false)
    expect(can(null, 'issues.create')).toBe(false)
  })
})
