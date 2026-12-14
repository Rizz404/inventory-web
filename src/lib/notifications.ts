import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/api/resources'
import { chunk } from './list'

const POLL_MS = 60_000

/** Unread badge count. Polls every minute; TanStack Query pauses interval refetches on hidden tabs. */
export function useUnreadCount() {
  return useQuery({
    queryKey: ['notifications', 'count', { isRead: false }],
    queryFn: () => api.notifications.count({ isRead: false }),
    select: (r) => r.data,
    refetchInterval: POLL_MS,
    refetchIntervalInBackground: false,
    staleTime: POLL_MS / 2,
  })
}

/** Mark read/unread in batches of 100 (bulk payload limit), then refresh lists and the badge. */
export function useMarkNotifications() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ ids, read }: { ids: string[]; read: boolean }) => {
      for (const part of chunk(ids, 100)) await (read ? api.notifications.markRead(part) : api.notifications.markUnread(part))
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  })
}

/** Collect every unread id via the cursor endpoint, so "mark all read" covers more than one page. */
export async function allUnreadIds() {
  const ids: string[] = []
  let cursor: string | undefined
  for (let guard = 0; guard < 50; guard++) {
    const page = await api.notifications.cursor({ isRead: false, limit: 100, cursor })
    ids.push(...(page.data ?? []).map((n) => n.id))
    if (!page.cursor.hasNextPage || !page.cursor.nextCursor) break
    cursor = page.cursor.nextCursor
  }
  return ids
}
