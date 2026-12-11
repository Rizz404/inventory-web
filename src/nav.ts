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

type NavKey = keyof Messages['nav']

export interface NavItem {
  to: '/' | '/assets' | '/scan' | '/movements' | '/maintenance' | '/issues' | '/categories' | '/locations' | '/users' | '/scan-logs' | '/notifications'
  label: NavKey
  icon: LucideIcon
  roles: UserRole[]
}
export interface NavGroup {
  label: NavKey
  items: NavItem[]
}

const ALL: UserRole[] = ['Admin', 'Staff', 'Employee']
const OPS: UserRole[] = ['Admin', 'Staff']
const ADMIN: UserRole[] = ['Admin']

// Mirrors the backend's AuthorizeRole matrix; Employees see their own assets and reports.
export const NAV: NavGroup[] = [
  {
    label: 'overview',
    items: [
      { to: '/', label: 'dashboard', icon: LayoutDashboard, roles: ALL },
      { to: '/notifications', label: 'notifications', icon: Bell, roles: ALL },
    ],
  },
  {
    label: 'assets',
    items: [
      { to: '/assets', label: 'allAssets', icon: Package, roles: ALL },
      { to: '/scan', label: 'scan', icon: ScanLine, roles: ALL },
    ],
  },
  {
    label: 'operations',
    items: [
      { to: '/movements', label: 'movements', icon: ArrowLeftRight, roles: OPS },
      { to: '/maintenance', label: 'maintenance', icon: Wrench, roles: OPS },
      { to: '/issues', label: 'issues', icon: TriangleAlert, roles: ALL },
    ],
  },
  {
    label: 'masterData',
    items: [
      { to: '/categories', label: 'categories', icon: FolderTree, roles: ADMIN },
      { to: '/locations', label: 'locations', icon: MapPin, roles: ADMIN },
    ],
  },
  {
    label: 'admin',
    items: [
      { to: '/users', label: 'users', icon: Users, roles: ADMIN },
      { to: '/scan-logs', label: 'scanLogs', icon: History, roles: ADMIN },
    ],
  },
]

export function navFor(role: UserRole): NavGroup[] {
  return NAV.map((g) => ({ ...g, items: g.items.filter((i) => i.roles.includes(role)) })).filter(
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
