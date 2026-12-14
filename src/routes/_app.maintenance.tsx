import { createFileRoute } from '@tanstack/react-router'
import { requireRole } from '@/auth'
import { Pending } from '@/components/Pending'

export const Route = createFileRoute('/_app/maintenance')({
  beforeLoad: requireRole('maintenance.view'),
  component: () => <Pending title="maintenance" />,
})
