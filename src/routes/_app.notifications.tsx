import { useInfiniteQuery } from '@tanstack/react-query'
import { createFileRoute, Link, useNavigate, type LinkProps } from '@tanstack/react-router'
import { CheckCheck, Circle, LoaderCircle, Pencil } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { NOTIFICATION_PRIORITIES, NOTIFICATION_TYPES } from '@/api/enums'
import { api } from '@/api/resources'
import type { Notification, NotificationPriority, NotificationType } from '@/api/types'
import { requireRole, useCan, useUser } from '@/auth'
import { NotificationPriorityChip } from '@/components/Chip'
import { CursorList } from '@/components/CursorList'
import { DeleteRowButton } from '@/components/DeleteActions'
import { EntityPicker } from '@/components/EntityPicker'
import { NewButton } from '@/components/RowButtons'
import { WithDetail } from '@/components/WithDetail'
import { NotificationForm } from '@/features/notifications/NotificationForm'
import { BulkBar } from '@/components/DataTable'
import { FilterSelect, ListToolbar } from '@/components/ListToolbar'
import { InsightsLink } from '@/components/InsightsLink'
import { PageHeader } from '@/components/PageHeader'
import { Empty } from '@/components/QueryState'
import { formatDate, formatDateTime } from '@/format'
import { useErrorMessage } from '@/lib/errors'
import { bool, pick, str } from '@/lib/list'
import { notificationLink } from '@/lib/notificationLink'
import { allUnreadIds, useMarkNotifications, useUnreadCount } from '@/lib/notifications'
import { useSelection } from '@/lib/selection'

const PAGE_SIZE = 20

interface NotificationSearch {
  search?: string
  type?: NotificationType
  priority?: NotificationPriority
  isRead?: boolean
  /** Admin only: whose notifications to show (the API forces everyone else to themselves). */
  userId?: string
}

export const Route = createFileRoute('/_app/notifications')({
  beforeLoad: requireRole('notifications.view'),
  validateSearch: (s: Record<string, unknown>): NotificationSearch => ({
    search: str(s.search),
    type: pick(NOTIFICATION_TYPES, s.type),
    priority: pick(NOTIFICATION_PRIORITIES, s.priority),
    isRead: bool(s.isRead),
    userId: str(s.userId),
  }),
  component: NotificationsPage,
})

function NotificationsPage() {
  const { t } = useTranslation()
  const s = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const set = (patch: Partial<NotificationSearch>) => navigate({ search: (prev) => ({ ...prev, ...patch }) })
  const selection = useSelection()
  const mark = useMarkNotifications()
  const unread = useUnreadCount()
  const errorMessage = useErrorMessage()
  const [status, setStatus] = useState<string | null>(null)
  const [markingAll, setMarkingAll] = useState(false)
  const can = useCan()
  const manage = can('notifications.manage')
  const [editing, setEditing] = useState<Notification | 'new' | null>(null)
  // Mark read/unread only touches the caller's own rows, so it is offered only for your own list.
  const other = manage && !!s.userId

  const filters = { search: s.search, type: s.type, priority: s.priority, isRead: s.isRead, userId: manage ? s.userId : undefined }
  const q = useInfiniteQuery({
    queryKey: ['notifications', 'cursor', filters],
    queryFn: async ({ pageParam }) => {
      const r = await api.notifications.cursor({ ...filters, limit: PAGE_SIZE, cursor: pageParam })
      return { data: r.data ?? [], next: r.cursor.hasNextPage && r.cursor.nextCursor ? r.cursor.nextCursor : undefined }
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.next as string | undefined,
  })

  const filtered = !!(s.search || s.type || s.priority || s.isRead !== undefined)
  const selected = [...selection.ids]

  async function markAll() {
    setMarkingAll(true)
    setStatus(null)
    try {
      const ids = await allUnreadIds()
      if (ids.length) await mark.mutateAsync({ ids, read: true })
      setStatus(t('notifications.markedAll'))
    } catch (e) {
      setStatus(errorMessage(e))
    } finally {
      setMarkingAll(false)
    }
  }

  return (
    <>
      <PageHeader
        title={t('nav.notifications')}
        actions={
          <>
            {can('notifications.statistics') && <InsightsLink resource="notifications" />}
            {manage && <NewButton onClick={() => setEditing('new')}>{t('notificationForm.new')}</NewButton>}
            {!other && (
              <button type="button" className="btn" disabled={markingAll || !unread.data} onClick={markAll}>
                {markingAll ? <LoaderCircle size={15} className="animate-spin" aria-hidden /> : <CheckCheck size={15} aria-hidden />}
                {t('notifications.markAllRead')}
              </button>
            )}
          </>
        }
      >
        {!other && unread.data !== undefined && t('notifications.unreadCount', { count: unread.data })}
      </PageHeader>
      {editing === 'new' && <NotificationForm userId={s.userId} onClose={() => setEditing(null)} />}
      {editing && editing !== 'new' && (
        <WithDetail item={editing} queryKey="notifications" fetch={(id) => api.notifications.get(id)} onClose={() => setEditing(null)}>
          {(n) => <NotificationForm notification={n} onClose={() => setEditing(null)} />}
        </WithDetail>
      )}
      {manage && (
        <div className="mb-4 max-w-sm">
          <EntityPicker kind="user" label={t('notificationForm.viewing')} placeholder={t('notificationForm.me')} value={s.userId} onChange={(userId) => set({ userId })} />
        </div>
      )}
      <p role="status" className="sr-only" aria-live="polite">
        {status}
      </p>
      {status && <p className="mb-3 text-sm text-ink-2">{status}</p>}

      <ListToolbar
        search={s.search}
        onSearch={(search) => set({ search })}
        placeholder={t('notifications.search')}
        filtered={filtered}
        onClear={() => navigate({ search: {} })}
      >
        <FilterSelect
          label={t('notifications.state')}
          anyLabel={t('notifications.anyState')}
          value={s.isRead === undefined ? undefined : String(s.isRead)}
          options={[
            { value: 'false', label: t('notifications.unread') },
            { value: 'true', label: t('notifications.read') },
          ]}
          onChange={(v) => set({ isRead: bool(v) })}
        />
        <FilterSelect
          label={t('notifications.type')}
          anyLabel={t('notifications.anyType')}
          value={s.type}
          options={NOTIFICATION_TYPES.map((v) => ({ value: v, label: t(`notificationType.${v}`) }))}
          onChange={(type) => set({ type })}
        />
        <FilterSelect
          label={t('notifications.priority')}
          anyLabel={t('notifications.anyPriority')}
          value={s.priority}
          options={NOTIFICATION_PRIORITIES.map((v) => ({ value: v, label: t(`notificationPriority.${v}`) }))}
          onChange={(priority) => set({ priority })}
        />
      </ListToolbar>

      {!other && (
      <BulkBar count={selected.length} onClear={selection.clear}>
        <button
          type="button"
          className="btn h-8"
          disabled={mark.isPending}
          onClick={() => mark.mutate({ ids: selected, read: true }, { onSuccess: selection.clear })}
        >
          {t('notifications.markRead')}
        </button>
        <button
          type="button"
          className="btn h-8"
          disabled={mark.isPending}
          onClick={() => mark.mutate({ ids: selected, read: false }, { onSuccess: selection.clear })}
        >
          {t('notifications.markUnread')}
        </button>
      </BulkBar>
      )}

      <CursorList
        label={t('nav.notifications')}
        query={q}
        empty={<Empty title={filtered ? t('notifications.emptyFiltered') : t('notifications.empty')} />}
        item={(n) => (
          <NotificationRow
            n={n}
            checked={selection.ids.has(n.id)}
            onToggle={other ? undefined : () => selection.toggle(n.id)}
            onOpen={() => !other && !n.isRead && mark.mutate({ ids: [n.id], read: true })}
            admin={
              manage && (
                <>
                  <button type="button" className="btn btn-ghost h-8 w-8 px-0" aria-label={`${t('notificationForm.edit')}: ${n.title}`} onClick={() => setEditing(n)}>
                    <Pencil size={15} />
                  </button>
                  <DeleteRowButton label={n.title} resource="notifications" remove={() => api.notifications.remove(n.id)} />
                </>
              )
            }
          />
        )}
      />
      <p className="mt-4 text-xs text-ink-3">{t('notifications.pollingNote')}</p>
    </>
  )
}

function NotificationRow({
  n,
  checked,
  onToggle,
  onOpen,
  admin,
}: {
  n: Notification
  checked: boolean
  onToggle?: () => void
  onOpen: () => void
  admin?: React.ReactNode
}) {
  const { t } = useTranslation()
  const role = useUser()!.role
  const link = notificationLink(n, role)
  return (
    <div className={`flex gap-3 px-4 py-3 ${n.isRead ? '' : 'bg-sticker-tint/35'}`}>
      {onToggle && <input type="checkbox" className="mt-1 size-4 shrink-0 accent-ink" aria-label={n.title} checked={checked} onChange={onToggle} />}
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {!n.isRead && (
            <Circle size={8} className="fill-sticker text-sticker" aria-label={t('notifications.unread')} />
          )}
          <span className={n.isRead ? 'font-medium' : 'font-semibold'}>{n.title}</span>
          {n.priority !== 'NORMAL' && <NotificationPriorityChip value={n.priority} />}
        </p>
        <p className="mt-0.5 text-sm text-ink-2">{n.message}</p>
        <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-ink-3">
          <span>{t(`notificationType.${n.type}`)}</span>
          <time dateTime={n.createdAt}>{formatDateTime(n.createdAt)}</time>
          {n.expiresAt && <span>{t('notifications.expires', { date: formatDate(n.expiresAt) ?? '' })}</span>}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1 self-center">
        {link && (
          <Link {...(link as LinkProps)} className="btn h-8" onClick={onOpen}>
            {t('notifications.open')}
          </Link>
        )}
        {admin}
      </div>
    </div>
  )
}
