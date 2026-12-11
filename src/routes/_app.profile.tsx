import { createFileRoute } from '@tanstack/react-router'
import { Pending } from '@/components/Pending'

export const Route = createFileRoute('/_app/profile')({
  component: () => <Pending title="profile" />,
})
