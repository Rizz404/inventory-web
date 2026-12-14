import { useQueries } from '@tanstack/react-query'
import { formatNumber } from '@/format'

/**
 * Faceted counts for one filter: how many rows each value would give, keeping the other active
 * filters. Uses the resource's `/count` endpoint once per value.
 */
export function useFacetCounts<V extends string>(
  resource: string,
  field: string,
  values: readonly V[],
  base: Record<string, unknown>,
  count: (query: Record<string, unknown>) => Promise<{ data: number }>,
) {
  const rest = { ...base, [field]: undefined }
  const results = useQueries({
    queries: values.map((v) => ({
      queryKey: [resource, 'count', { ...rest, [field]: v }],
      queryFn: () => count({ ...rest, [field]: v }),
      select: (r: { data: number }) => r.data,
      staleTime: 30_000,
    })),
  })
  return (v: V) => results[values.indexOf(v)]?.data
}

/** "Active · 12" while the count is known, plain label otherwise. */
export const withCount = (label: string, n: number | undefined) => (n === undefined ? label : `${label} · ${formatNumber(n)}`)
