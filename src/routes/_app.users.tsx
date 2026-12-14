import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { KeyRound } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ROLES } from '@/api/enums'
import { api } from '@/api/resources'
import { SORT } from '@/api/sort'
import type { User, UserRole } from '@/api/types'
import { requireRole, useCan } from '@/auth'
import { Avatar } from '@/components/AppShell'
import { ActiveChip, RoleChip } from '@/components/Chip'
import { DataTable, type Column } from '@/components/DataTable'
import { FilterSelect, ListToolbar } from '@/components/ListToolbar'
import { ExportMenu } from '@/components/ExportMenu'
import { ImportButton } from '@/components/ImportButton'
import { InsightsLink } from '@/components/InsightsLink'
import { PageHeader } from '@/components/PageHeader'
import { EditRowButton, NewButton } from '@/components/RowButtons'
import { ResetPasswordDialog } from '@/features/users/ResetPasswordDialog'
import { UserForm } from '@/features/users/UserForm'
import { Empty } from '@/components/QueryState'
import { formatDate } from '@/format'
import { bool, exportBody, parseList, pick, str, toQuery, type ListSearch } from '@/lib/list'
import { useFacetCounts, withCount } from '@/lib/facets'
import { useListDelete } from '@/lib/useListDelete'

const PAGE_SIZE = 20

interface UserSearch extends ListSearch {
  role?: UserRole
  isActive?: boolean
  employeeId?: string
}

export const Route = createFileRoute('/_app/users')({
  beforeLoad: requireRole('users.view'),
  validateSearch: (s: Record<string, unknown>): UserSearch => ({
    ...parseList(s, SORT.users),
    role: pick(ROLES, s.role),
    isActive: bool(s.isActive),
    employeeId: str(s.employeeId),
  }),
  component: UsersPage,
})

function UsersPage() {
  const { t } = useTranslation()
  const s = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const set = (patch: Partial<UserSearch>) => navigate({ search: (prev) => ({ ...prev, page: undefined, ...patch }) })

  const can = useCan()
  const canWrite = can('users.write')
  const [editing, setEditing] = useState<User | 'new' | null>(null)
  const [resetting, setResetting] = useState<User | null>(null)
  const del = useListDelete({
    resource: 'users',
    enabled: can('users.delete'),
    bulkDelete: (ids) => api.users.bulkDelete(ids),
    remove: (id) => api.users.remove(id),
  })

  const query = { ...toQuery(s, PAGE_SIZE), role: s.role, isActive: s.isActive, employeeId: s.employeeId }
  const roleCount = useFacetCounts('users', 'role', ROLES, { search: s.search, isActive: s.isActive, employeeId: s.employeeId }, (q) => api.users.count(q))
  const q = useQuery({
    queryKey: ['users', 'list', query],
    queryFn: () => api.users.list(query),
    placeholderData: keepPreviousData,
  })

  const columns: Column<User>[] = [
    {
      key: 'user',
      header: t('users.user'),
      sort: 'fullName',
      cell: (u) => (
        <span className="flex items-center gap-3">
          <Avatar user={u} />
          <span className="min-w-0">
            <Link to="/users/$id" params={{ id: u.id }} className="block truncate font-medium hover:underline">
              {u.fullName}
            </Link>
            <span className="block truncate text-xs text-ink-2">@{u.name}</span>
          </span>
        </span>
      ),
    },
    { key: 'email', header: t('users.email'), sort: 'email', className: 'hidden lg:table-cell', cell: (u) => u.email },
    { key: 'role', header: t('users.role'), sort: 'role', cell: (u) => <RoleChip value={u.role} /> },
    {
      key: 'employeeId',
      header: t('users.employeeId'),
      sort: 'employeeId',
      className: 'hidden md:table-cell',
      cell: (u) => (u.employeeId ? <span className="code">{u.employeeId}</span> : <span className="text-ink-3">{t('common.none')}</span>),
    },
    { key: 'active', header: t('users.status'), sort: 'isActive', className: 'hidden sm:table-cell', cell: (u) => <ActiveChip value={u.isActive} /> },
    {
      key: 'lastLogin',
      header: t('users.lastLogin'),
      className: 'hidden xl:table-cell tabular-nums',
      cell: (u) => formatDate(u.lastLogin) ?? <span className="text-ink-3">{t('users.never')}</span>,
    },
  ]

  return (
    <>
      <PageHeader
        title={t('nav.users')}
        actions={
          <>
          <InsightsLink resource="users" />
          {canWrite && <ImportButton kind="users" />}
          {canWrite && <NewButton onClick={() => setEditing('new')}>{t('userForm.new')}</NewButton>}
          {can('users.export') && (
            <ExportMenu
              prefix="users"
              // User export filters use snake_case keys (domain/user.go UserFilterOptions).
              run={(format) => api.users.exportList(exportBody(format, s, { role: s.role, is_active: s.isActive, employee_id: s.employeeId }))}
            />
          )}
          </>
        }
      />
      {editing && <UserForm user={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}
      {resetting && <ResetPasswordDialog user={resetting} onClose={() => setResetting(null)} />}
      <ListToolbar
        search={s.search}
        onSearch={(search) => set({ search })}
        placeholder={t('users.search')}
        filtered={!!(s.search || s.role || s.isActive !== undefined || s.employeeId)}
        onClear={() => navigate({ search: {} })}
      >
        <FilterSelect
          label={t('users.role')}
          anyLabel={t('users.anyRole')}
          value={s.role}
          options={ROLES.map((r) => ({ value: r, label: withCount(t(`role.${r}`), roleCount(r)) }))}
          onChange={(role) => set({ role })}
        />
        <FilterSelect
          label={t('users.status')}
          anyLabel={t('users.anyStatus')}
          value={s.isActive === undefined ? undefined : String(s.isActive)}
          options={[
            { value: 'true', label: t('users.active') },
            { value: 'false', label: t('users.inactive') },
          ]}
          onChange={(v) => set({ isActive: bool(v) })}
        />
        <input
          key={s.employeeId}
          type="search"
          className="field w-40"
          aria-label={t('users.employeeId')}
          placeholder={t('users.employeeId')}
          defaultValue={s.employeeId}
          onKeyDown={(e) => {
            if (e.key === 'Enter') set({ employeeId: str(e.currentTarget.value) })
          }}
        />
      </ListToolbar>
      {del.banner}
      {del.bar}
      <DataTable
        label={t('nav.users')}
        query={q}
        columns={columns}
        sort={s}
        onSort={(sort) => set(sort)}
        onPage={(page) => navigate({ search: (prev) => ({ ...prev, page: page > 1 ? page : undefined }) })}
        selection={del.selection}
        actions={(u) => (
          <>
            {canWrite && <EditRowButton label={t('userForm.edit', { name: u.fullName })} onClick={() => setEditing(u)} />}
            {canWrite && (
              <button type="button" className="btn btn-ghost h-8 w-8 px-0" aria-label={`${t('userForm.resetAction')}: ${u.fullName}`} title={t('userForm.resetAction')} onClick={() => setResetting(u)}>
                <KeyRound size={15} />
              </button>
            )}
            {del.row(u.id, u.fullName)}
          </>
        )}
        empty={<Empty title={t('users.empty')} />}
        card={(u) => (
          <span className="flex items-center gap-3">
            <Avatar user={u} />
            <span className="min-w-0 flex-1">
              <Link to="/users/$id" params={{ id: u.id }} className="block truncate font-medium hover:underline">
                {u.fullName}
              </Link>
              <span className="block truncate text-xs text-ink-2">{u.email}</span>
            </span>
            <RoleChip value={u.role} />
          </span>
        )}
      />
    </>
  )
}
