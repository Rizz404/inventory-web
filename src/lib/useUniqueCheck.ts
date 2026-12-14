import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import type { ApiSuccess, Exists } from '@/api/types'

/**
 * Live "is this value taken?" check against a `check/*` endpoint. The endpoints have no exclude
 * parameter, so the entity's own current value counts as available when editing.
 */
export function useUniqueCheck(key: string, value: string | undefined, check: (v: string) => Promise<ApiSuccess<Exists>>, own?: string | null) {
  const [debounced, setDebounced] = useState(value?.trim() ?? '')
  useEffect(() => {
    const h = setTimeout(() => setDebounced(value?.trim() ?? ''), 350)
    return () => clearTimeout(h)
  }, [value])

  const skip = !debounced || debounced === own?.trim()
  const q = useQuery({
    queryKey: ['unique', key, debounced],
    queryFn: () => check(debounced),
    enabled: !skip,
    staleTime: 10_000,
    select: (r) => r.data.exists,
  })
  const pending = (value?.trim() ?? '') !== debounced || (!skip && q.isFetching)
  return { taken: !skip && q.data === true, pending, checked: !skip && q.data !== undefined }
}
