import { createFileRoute } from '@tanstack/react-router'
import { requireRole } from '@/auth'
import { Pending } from '@/components/Pending'

export const Route = createFileRoute('/_app/locations')({
  beforeLoad: requireRole('Admin'),
  component: () => <Pending title="locations" />,
})
