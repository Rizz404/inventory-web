import { useSyncExternalStore } from 'react'
import { redirect } from '@tanstack/react-router'
import { refreshSession, session } from './api/client'
import { api } from './api/resources'
import type { User } from './api/types'
import { can, type Permission } from './permissions'

export { can }

let user: User | null = null
let restoring: Promise<User | null> | null = null
const listeners = new Set<() => void>()

function setUser(next: User | null) {
  user = next
  listeners.forEach((l) => l())
}

session.onEnd(() => setUser(null))

export const auth = {
  get user() {
    return user
  },
  /** Restore the session from the stored refresh token once per page load. */
  ensure(): Promise<User | null> {
    if (user) return Promise.resolve(user)
    restoring ??= (async () => {
      if (!session.refreshToken || !(await refreshSession())) return null
      const res = await api.profile.get().catch(() => null)
      setUser(res?.data ?? null)
      return user
    })().finally(() => {
      restoring = null
    })
    return restoring
  },
  async login(email: string, password: string) {
    const res = await api.auth.login({ email, password })
    session.set(res.data)
    setUser(res.data.user)
    return res.data.user
  },
  /** The backend has no logout endpoint; dropping both tokens ends the session client-side. */
  logout() {
    session.clear()
    setUser(null)
  },
  setUser,
}

export function useUser() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => user,
  )
}

/** True when the signed-in user's role holds `permission` (see permissions.ts). */
export function useCan() {
  const role = useUser()?.role
  return (permission: Permission) => can(role, permission)
}

/** Route `beforeLoad` guard driven by the shared permission table. */
export function requireRole(permission: Permission) {
  return () => {
    if (!can(user?.role, permission)) throw redirect({ to: '/' })
  }
}
