import { createFileRoute } from '@tanstack/react-router'
import { requireRole } from '@/auth'
import { Pending } from '@/components/Pending'

export const Route = createFileRoute('/_app/users')({
  beforeLoad: requireRole('users.view'),
  component: () => <Pending title="users" />,
})
