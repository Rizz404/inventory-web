import { describe, expect, it } from 'vitest'
import { notificationLink } from './notificationLink'

describe('notificationLink', () => {
  it('opens assets directly', () => {
    expect(notificationLink({ relatedEntityType: 'asset', relatedEntityId: 'a1' }, 'Employee')).toEqual({ to: '/assets/$id', params: { id: 'a1' } })
  })

  it('opens the issue for everyone', () => {
    expect(notificationLink({ relatedEntityType: 'issue_report', relatedEntityId: 'i1' }, 'Employee')).toEqual({ to: '/issues/$id', params: { id: 'i1' } })
  })

  it('filters operations lists by the related asset for staff', () => {
    expect(notificationLink({ relatedEntityType: 'maintenance_record', relatedEntityId: 'r1', relatedAssetId: 'a1' }, 'Staff')).toEqual({
      to: '/maintenance',
      search: { tab: 'records', assetId: 'a1' },
    })
    expect(notificationLink({ relatedEntityType: 'asset_movement', relatedEntityId: 'm1', relatedAssetId: 'a1' }, 'Admin')).toEqual({
      to: '/movements',
      search: { assetId: 'a1' },
    })
  })

  it('falls back to the asset when the role cannot open the page', () => {
    expect(notificationLink({ relatedEntityType: 'asset_movement', relatedEntityId: 'm1', relatedAssetId: 'a1' }, 'Employee')).toEqual({
      to: '/assets/$id',
      params: { id: 'a1' },
    })
    expect(notificationLink({ relatedEntityType: 'category', relatedEntityId: 'c1' }, 'Staff')).toBeNull()
  })

  it('returns null without any target', () => {
    expect(notificationLink({}, 'Admin')).toBeNull()
  })
})
