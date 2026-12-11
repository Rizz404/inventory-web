import { createFileRoute } from '@tanstack/react-router'
import { Pending } from '@/components/Pending'

export const Route = createFileRoute('/_app/scan')({
  component: () => <Pending title="scan" />,
})
