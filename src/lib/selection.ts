import { useState } from 'react'

export interface Selection {
  ids: ReadonlySet<string>
  toggle: (id: string) => void
  setMany: (ids: string[], on: boolean) => void
  clear: () => void
}

export function useSelection(): Selection {
  const [ids, setIds] = useState<ReadonlySet<string>>(new Set())
  return {
    ids,
    toggle: (id) =>
      setIds((prev) => {
        const next = new Set(prev)
        if (!next.delete(id)) next.add(id)
        return next
      }),
    setMany: (list, on) =>
      setIds((prev) => {
        const next = new Set(prev)
        list.forEach((id) => (on ? next.add(id) : next.delete(id)))
        return next
      }),
    clear: () => setIds(new Set()),
  }
}
