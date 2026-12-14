import { describe, expect, it } from 'vitest'
import { parseDemoAccounts } from './demo'

describe('parseDemoAccounts', () => {
  it('stays empty without config', () => {
    expect(parseDemoAccounts(undefined)).toEqual([])
    expect(parseDemoAccounts('')).toEqual([])
  })

  it('parses emails, roles and optional public passwords', () => {
    expect(parseDemoAccounts('admin@x.io:Admin, staff@x.io:Staff:pa:ss ,bad-entry,emp@x.io')).toEqual([
      { email: 'admin@x.io', role: 'Admin', password: undefined },
      { email: 'staff@x.io', role: 'Staff', password: 'pa:ss' },
      { email: 'emp@x.io', role: undefined, password: undefined },
    ])
  })
})
