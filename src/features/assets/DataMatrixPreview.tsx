import { useQuery } from '@tanstack/react-query'
import { QrCode } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { encodeDataMatrix } from '@/lib/datamatrix'

/** Live preview of the Data Matrix that will be generated and uploaded for `tag`. */
export function DataMatrixPreview({ tag, note }: { tag: string; note?: string }) {
  const { t } = useTranslation()
  const [debounced, setDebounced] = useState(tag)
  useEffect(() => {
    const h = setTimeout(() => setDebounced(tag.trim()), 300)
    return () => clearTimeout(h)
  }, [tag])
  const q = useQuery({
    queryKey: ['datamatrix', debounced],
    queryFn: () => encodeDataMatrix(debounced, 4),
    enabled: debounced.length > 0,
    staleTime: Infinity,
    gcTime: 60_000,
  })
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (!q.data) return
    const u = URL.createObjectURL(q.data)
    // Syncing a browser resource (an object URL) with the query result.
    // oxlint-disable-next-line react/set-state-in-effect
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [q.data])

  return (
    <div className="flex items-center gap-3 rounded-md border border-dashed border-rule-strong p-3">
      <div className="grid size-16 shrink-0 place-items-center bg-label">
        {url ? <img src={url} alt={t('assets.matrixAlt', { tag: debounced })} className="size-full object-contain" /> : <QrCode size={22} className="text-ink-3" aria-hidden />}
      </div>
      <p className="text-sm text-ink-2">{note ?? t('matrix.generated')}</p>
    </div>
  )
}
