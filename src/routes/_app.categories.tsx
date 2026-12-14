import { createFileRoute } from '@tanstack/react-router'
import { requireRole } from '@/auth'
import { Pending } from '@/components/Pending'

export const Route = createFileRoute('/_app/categories')({
  beforeLoad: requireRole('categories.view'),
  component: () => <Pending title="categories" />,
})
