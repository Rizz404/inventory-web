import type { Notification, UserRole } from '@/api/types'
import { can } from '@/permissions'

export type NotificationLink =
  | { to: '/assets/$id'; params: { id: string } }
  | { to: '/issues/$id'; params: { id: string } }
  | { to: '/movements'; search: Record<string, string> }
  | { to: '/maintenance'; search: Record<string, string> }
  | { to: '/categories'; search: Record<string, string> }
  | { to: '/locations'; search: Record<string, string> }

/**
 * Where a notification should open, from `relatedEntityType`/`relatedEntityId` (values emitted by
 * inventory-api services). Falls back to the related asset when the role cannot open the target page.
 */
export function notificationLink(n: Pick<Notification, 'relatedEntityType' | 'relatedEntityId' | 'relatedAssetId'>, role: UserRole): NotificationLink | null {
  const id = n.relatedEntityId
  const asset = n.relatedAssetId
  const toAsset = asset ? ({ to: '/assets/$id', params: { id: asset } } as const) : null
  if (!id) return toAsset

  switch (n.relatedEntityType?.toLowerCase()) {
    case 'asset':
      return { to: '/assets/$id', params: { id } }
    case 'issue_report':
      return can(role, 'issues.view') ? { to: '/issues/$id', params: { id } } : toAsset
    case 'asset_movement':
      return can(role, 'movements.view') ? { to: '/movements', search: asset ? { assetId: asset } : {} } : toAsset
    case 'maintenance_schedule':
      return can(role, 'maintenance.view') ? { to: '/maintenance', search: asset ? { assetId: asset } : {} } : toAsset
    case 'maintenance_record':
      return can(role, 'maintenance.view') ? { to: '/maintenance', search: { tab: 'records', ...(asset ? { assetId: asset } : {}) } } : toAsset
    case 'category':
      return can(role, 'categories.view') ? { to: '/categories', search: { parentId: id } } : null
    case 'location':
      return can(role, 'locations.view') ? { to: '/locations', search: {} } : null
    default:
      return toAsset
  }
}
