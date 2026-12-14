import { Link, Outlet, useNavigate, useRouterState } from '@tanstack/react-router'
import { Bell, LogOut, Menu, ScanLine, Search, X } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { User } from '@/api/types'
import { auth } from '@/auth'
import { useUnreadCount } from '@/lib/notifications'
import { navFor, tabsFor } from '@/nav'
import { LanguageSelect } from './LanguageSelect'
import { LabelMark } from './LabelMark'

export function AppShell({ user }: { user: User }) {
  const { t } = useTranslation()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  // Drawer remembers the path it was opened on, so navigating closes it without an effect.
  const [drawerPath, setDrawerPath] = useState<string | null>(null)
  const drawer = drawerPath === pathname
  const setDrawer = (open: boolean) => setDrawerPath(open ? pathname : null)
  const closeBtn = useRef<HTMLButtonElement>(null)
  const menuBtn = useRef<HTMLButtonElement>(null)
  const wasOpen = useRef(false)
  // Move focus into the drawer when it opens and back to the menu button when it closes.
  useEffect(() => {
    // Wait a frame: the drawer becomes visible in this commit and hidden elements cannot take focus.
    const id = requestAnimationFrame(() => {
      if (drawer) closeBtn.current?.focus()
      else if (wasOpen.current) menuBtn.current?.focus()
      wasOpen.current = drawer
    })
    return () => cancelAnimationFrame(id)
  }, [drawer])

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_1fr]">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-label focus:p-2"
      >
        {t('shell.skip')}
      </a>

      {/* Kraft rail: desktop sidebar, mobile drawer */}
      <aside
        // Closed below lg it is also invisible, so its links leave the tab order.
        className={`fixed inset-y-0 left-0 z-40 w-64 -translate-x-full bg-kraft-200 text-kraft-ink transition-transform duration-300 ease-[var(--ease-out-expo)] lg:visible lg:sticky lg:top-0 lg:h-dvh lg:w-auto lg:translate-x-0 ${drawer ? 'visible translate-x-0' : 'max-lg:invisible'}`}
        aria-label={t('shell.menu')}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && drawer) setDrawer(false)
        }}
      >
        <div className="flex h-full flex-col">
          <div className="flex h-14 items-center justify-between gap-2 px-4">
            <Link to="/" className="flex items-center gap-2 font-semibold tracking-tight">
              <LabelMark />
              {t('app.name')}
            </Link>
            <button
              ref={closeBtn}
              type="button"
              className="btn btn-ghost h-8 w-8 px-0 lg:hidden"
              aria-label={t('shell.closeMenu')}
              onClick={() => setDrawer(false)}
            >
              <X size={18} />
            </button>
          </div>
          <RailNav user={user} />
          <div className="border-t border-kraft-300 p-3">
            <Link
              to="/profile"
              className="flex items-center gap-3 rounded-md p-2 hover:bg-kraft-100"
              activeProps={{ className: 'bg-kraft-100' }}
            >
              <Avatar user={user} />
              <span className="min-w-0 leading-tight">
                <span className="block truncate text-sm font-medium">{user.fullName}</span>
                <span className="block text-xs">{t(`role.${user.role}`)}</span>
              </span>
            </Link>
          </div>
        </div>
      </aside>
      {drawer && (
        <div className="fixed inset-0 z-30 bg-ink/30 lg:hidden" aria-hidden onClick={() => setDrawer(false)} />
      )}

      <div className="flex min-w-0 flex-col" inert={drawer || undefined}>
        <TopBar menuRef={menuBtn} onMenu={() => setDrawer(true)} />
        <main id="main" tabIndex={-1} className="flex-1 outline-none px-4 pt-5 pb-28 sm:px-6 lg:px-8 lg:pb-10">
          <Outlet />
        </main>
      </div>

      <div inert={drawer || undefined}>
        <BottomTabs user={user} />
      </div>
    </div>
  )
}

function RailNav({ user }: { user: User }) {
  const { t } = useTranslation()
  return (
    <nav aria-label={t('shell.primaryNav')} className="flex-1 overflow-y-auto px-3 py-2">
      {navFor(user.role).map((group) => (
        <div key={group.label} className="mb-5">
          <h2 className="px-2 pb-1.5 text-xs font-semibold tracking-normal text-kraft-ink/80">
            {t(`nav.${group.label}`)}
          </h2>
          <ul className="space-y-0.5">
            {group.items.map((item) => (
              <li key={item.to}>
                <Link
                  to={item.to}
                  activeOptions={{ exact: item.to === '/' }}
                  className="flex h-9 items-center gap-2.5 rounded-md px-2 text-sm hover:bg-kraft-100"
                  activeProps={{ className: 'bg-paper font-semibold text-ink shadow-[var(--shadow-label)]' }}
                >
                  <item.icon size={17} strokeWidth={1.75} aria-hidden />
                  {t(`nav.${item.label}`)}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  )
}

function TopBar({ onMenu, menuRef }: { onMenu: () => void; menuRef: React.RefObject<HTMLButtonElement | null> }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [q, setQ] = useState('')

  function submit(e: FormEvent) {
    e.preventDefault()
    navigate({ to: '/assets', search: { search: q.trim() || undefined } })
  }

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-rule bg-paper/95 px-3 backdrop-blur-sm sm:px-6 lg:px-8">
      <button ref={menuRef} type="button" className="btn btn-ghost h-9 w-9 px-0 lg:hidden" aria-label={t('shell.openMenu')} onClick={onMenu}>
        <Menu size={19} />
      </button>
      <form role="search" onSubmit={submit} className="relative max-w-md flex-1">
        <Search size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-3" aria-hidden />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t('shell.search')}
          aria-label={t('shell.search')}
          className="field pl-9"
        />
      </form>
      <div className="ml-auto flex items-center gap-1">
        <LanguageSelect className="hidden sm:block" />
        <NotificationBell />
        <button type="button" className="btn btn-ghost h-9 w-9 px-0" aria-label={t('shell.signOut')} onClick={() => auth.logout()}>
          <LogOut size={18} />
        </button>
      </div>
    </header>
  )
}

function NotificationBell() {
  const { t } = useTranslation()
  const count = useUnreadCount().data ?? 0
  const label = count > 0 ? `${t('nav.notifications')}, ${t('notifications.unreadCount', { count })}` : t('nav.notifications')
  return (
    <Link to="/notifications" className="btn btn-ghost relative h-9 w-9 px-0" aria-label={label}>
      <Bell size={18} />
      {count > 0 && (
        <span
          aria-hidden
          className="absolute -top-0.5 -right-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full border-2 border-paper bg-sticker px-1 text-[10px] leading-none font-bold text-ink tabular-nums"
        >
          {count > 99 ? '99+' : count}
        </span>
      )}
    </Link>
  )
}

function BottomTabs({ user }: { user: User }) {
  const { t } = useTranslation()
  const tabs = tabsFor(user.role)
  const left = tabs.slice(0, 2)
  const right = tabs.slice(2)
  const tab = 'flex flex-1 flex-col items-center justify-center gap-0.5 pt-1 text-[11px] text-ink-2'

  return (
    <nav
      aria-label={t('shell.tabs')}
      className="fixed inset-x-0 bottom-0 z-20 flex h-16 items-stretch border-t border-rule bg-label pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      {left.map((i) => (
        <Link key={i.to} to={i.to} activeOptions={{ exact: i.to === '/' }} className={tab} activeProps={{ className: 'font-semibold text-ink' }}>
          <i.icon size={20} strokeWidth={1.75} aria-hidden />
          {t(`nav.${i.label}`)}
        </Link>
      ))}
      <div className="flex flex-1 items-start justify-center">
        <Link
          to="/scan"
          className="-mt-5 flex h-14 w-14 flex-col items-center justify-center rounded-full border-4 border-paper bg-sticker text-ink shadow-[var(--shadow-label)]"
          aria-label={t('nav.scan')}
        >
          <ScanLine size={24} strokeWidth={2} />
        </Link>
      </div>
      {right.map((i) => (
        <Link key={i.to} to={i.to} className={tab} activeProps={{ className: 'font-semibold text-ink' }}>
          <i.icon size={20} strokeWidth={1.75} aria-hidden />
          {t(`nav.${i.label}`)}
        </Link>
      ))}
    </nav>
  )
}

export function Avatar({ user, size = 32 }: { user: Pick<User, 'fullName' | 'avatarUrl'>; size?: number }) {
  const initials = user.fullName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
  return user.avatarUrl ? (
    <img src={user.avatarUrl} alt="" width={size} height={size} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
  ) : (
    <span
      aria-hidden
      className="grid shrink-0 place-items-center rounded-full bg-ink text-xs font-semibold text-paper"
      style={{ width: size, height: size }}
    >
      {initials}
    </span>
  )
}
