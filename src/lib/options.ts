import { useQuery } from '@tanstack/react-query'
import { api } from '@/api/resources'
import type { CategoryFilters, UserFilters } from '@/api/types'

export interface Option {
  value: string
  label: string
}

const STALE = 5 * 60_000

// shortcut: filter selects load the first 100 rows (API max); swap for a search-backed picker past ~100 rows.
export function useCategoryOptions(filters: CategoryFilters = {}): Option[] {
  const q = useQuery({
    queryKey: ['categories', 'options', filters],
    queryFn: () => api.categories.list({ ...filters, limit: 100, sortBy: 'categoryName', sortOrder: 'asc' }),
    staleTime: STALE,
  })
  return (q.data?.data ?? []).map((c) => ({ value: c.id, label: `${c.categoryName} (${c.categoryCode})` }))
}

export function useLocationOptions(): Option[] {
  const q = useQuery({
    queryKey: ['locations', 'options'],
    queryFn: () => api.locations.list({ limit: 100, sortBy: 'locationName', sortOrder: 'asc' }),
    staleTime: STALE,
  })
  return (q.data?.data ?? []).map((l) => ({ value: l.id, label: `${l.locationName} (${l.locationCode})` }))
}

export function useUserOptions(filters: UserFilters = {}): Option[] {
  const q = useQuery({
    queryKey: ['users', 'options', filters],
    queryFn: () => api.users.list({ ...filters, limit: 100, sortBy: 'fullName', sortOrder: 'asc' }),
    staleTime: STALE,
  })
  return (q.data?.data ?? []).map((u) => ({ value: u.id, label: u.fullName }))
}

export function useAssetOptions(): Option[] {
  const q = useQuery({
    queryKey: ['assets', 'options'],
    queryFn: () => api.assets.list({ limit: 100, sortBy: 'assetTag', sortOrder: 'asc' }),
    staleTime: STALE,
  })
  return (q.data?.data ?? []).map((a) => ({ value: a.id, label: `${a.assetTag} · ${a.assetName}` }))
}
