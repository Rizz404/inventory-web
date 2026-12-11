import { createFileRoute } from '@tanstack/react-router'
import { requireRole } from '@/auth'
import { Pending } from '@/components/Pending'

export const Route = createFileRoute('/_app/movements')({
  beforeLoad: requireRole('Admin', 'Staff'),
  component: () => <Pending title="movements" />,
})
