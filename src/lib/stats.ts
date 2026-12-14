import { useQuery } from '@tanstack/react-query'
import { api } from '@/api/resources'

export function usePersonalStats() {
  return useQuery({ queryKey: ['stats', 'personal'], queryFn: () => api.profile.statistics(), select: (r) => r.data })
}
