import type { Asset } from '@/api/types'

/**
 * Assets for which the requested destination changes nothing (mirrors asset_movement_service:
 * the target location must differ from the current one, and the target holder from the current holder).
 * The bulk endpoint does not check this itself, so the client does.
 */
export function movementProblems(
  assets: Pick<Asset, 'assetTag' | 'locationId' | 'assignedToId'>[],
  to: { toLocationId?: string; toUserId?: string },
) {
  if (!to.toLocationId && !to.toUserId) return []
  return assets.filter(
    (a) => (to.toLocationId !== undefined && to.toLocationId === a.locationId) || (to.toUserId !== undefined && to.toUserId === a.assignedToId),
  )
}
