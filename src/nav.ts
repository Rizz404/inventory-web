import type { LucideIcon } from 'lucide-react'
import {
  ArrowLeftRight,
  Bell,
  FolderTree,
  History,
  LayoutDashboard,
  MapPin,
  Package,
  ScanLine,
  TriangleAlert,
  Users,
  Wrench,
} from 'lucide-react'
import type { UserRole } from './api/types'
import type { Messages } from './i18n/en'
import { can, type Permission } from './permissions'

type NavKey = keyof Messages['nav']

export interface NavItem {
  to: '/' | '/assets' | '/scan' | '/movements' | '/maintenance' | '/issues' | '/categories' | '/locations' | '/users' | '/scan-logs' | '/notifications'
  label: NavKey
  icon: LucideIcon
  permission?: Permission
}
export interface NavGroup {
  label: NavKey
  items: NavItem[]
}

// Gated by the shared permission table, which mirrors the backend's AuthorizeRole matrix.
export const NAV: NavGroup[] = [
  {
    label: 'overview',
    items: [
      { to: '/', label: 'dashboard', icon: LayoutDashboard },
      { to: '/notifications', label: 'notifications', icon: Bell, permission: 'notifications.view' },
    ],
  },
  {
    label: 'assets',
    items: [
      { to: '/assets', label: 'allAssets', icon: Package, permission: 'assets.view' },
      { to: '/scan', label: 'scan', icon: ScanLine, permission: 'scan.use' },
    ],
  },
  {
    label: 'operations',
    items: [
      { to: '/movements', label: 'movements', icon: ArrowLeftRight, permission: 'movements.view' },
      { to: '/maintenance', label: 'maintenance', icon: Wrench, permission: 'maintenance.view' },
      { to: '/issues', label: 'issues', icon: TriangleAlert, permission: 'issues.view' },
    ],
  },
  {
    label: 'masterData',
    items: [
      { to: '/categories', label: 'categories', icon: FolderTree, permission: 'categories.view' },
      { to: '/locations', label: 'locations', icon: MapPin, permission: 'locations.view' },
    ],
  },
  {
    label: 'admin',
    items: [
      { to: '/users', label: 'users', icon: Users, permission: 'users.view' },
      { to: '/scan-logs', label: 'scanLogs', icon: History, permission: 'scanLogs.view' },
    ],
  },
]

export function navFor(role: UserRole): NavGroup[] {
  return NAV.map((g) => ({ ...g, items: g.items.filter((i) => !i.permission || can(role, i.permission)) })).filter(
    (g) => g.items.length > 0,
  )
}

/** Bottom tabs on mobile: four destinations around the central Scan action. */
export function tabsFor(role: UserRole): NavItem[] {
  const flat = navFor(role).flatMap((g) => g.items)
  const pick = (to: NavItem['to']) => flat.find((i) => i.to === to)
  const order: NavItem['to'][] =
    role === 'Employee' ? ['/', '/assets', '/issues', '/notifications'] : ['/', '/assets', '/issues', '/maintenance']
  return order.map(pick).filter((i): i is NavItem => !!i)
}
