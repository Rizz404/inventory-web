import { createFileRoute, Navigate, redirect } from '@tanstack/react-router'
import { AppShell } from '@/components/AppShell'
import { auth, useUser } from '@/auth'

export const Route = createFileRoute('/_app')({
  beforeLoad: async ({ location }) => {
    const user = await auth.ensure()
    if (!user) throw redirect({ to: '/login', search: { redirect: location.href } })
  },
  component: AppLayout,
})

function AppLayout() {
  // Reactive: sign-out or a failed refresh drops the user and lands here.
  const user = useUser()
  if (!user) return <Navigate to="/login" />
  return <AppShell user={user} />
}
