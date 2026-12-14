import { useQueryClient } from '@tanstack/react-query'
import type { BulkDeleteResult } from '@/api/types'
import { chunk } from './list'

/** Resource roots whose lists and statistics depend on each other (PRD §6 query keys). */
const RELATED: Record<string, string[]> = {
  assets: ['assets', 'stats', 'movements', 'issues', 'schedules', 'records', 'scanLogs'],
  movements: ['movements', 'assets', 'stats'],
  issues: ['issues', 'stats'],
  schedules: ['schedules', 'stats'],
  records: ['records', 'schedules', 'stats'],
  scanLogs: ['scanLogs', 'stats'],
  users: ['users', 'stats'],
  categories: ['categories', 'assets', 'stats'],
  locations: ['locations', 'assets', 'stats'],
  notifications: ['notifications'],
}

/** Invalidate a resource and everything that derives from it (lists, details, statistics). */
export function useInvalidate() {
  const qc = useQueryClient()
  return (resource: string) =>
    Promise.all((RELATED[resource] ?? [resource]).map((key) => qc.invalidateQueries({ queryKey: [key] })))
}

/** Bulk delete in chunks of 100 (backend max) and merge the per-chunk results. */
export async function bulkDeleteAll(ids: string[], remove: (part: string[]) => Promise<{ data: BulkDeleteResult }>) {
  const merged: BulkDeleteResult = { requestedIds: [], deletedIds: [] }
  for (const part of chunk(ids, 100)) {
    const { data } = await remove(part)
    merged.requestedIds.push(...(data.requestedIds ?? part))
    merged.deletedIds.push(...(data.deletedIds ?? []))
  }
  return merged
}
