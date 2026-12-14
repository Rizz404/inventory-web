import { ChevronDown, Download, LoaderCircle } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { ExportFormat } from '@/api/types'
import { saveExport } from '@/lib/download'
import { useErrorMessage } from '@/lib/errors'

/**
 * "Export" disclosure with PDF and Excel. `run` posts the export body; the response is saved via
 * the shared download helper. Errors are announced next to the button.
 */
export function ExportMenu({
  prefix,
  run,
  extra,
}: {
  /** Fallback filename prefix, e.g. `asset_list`. */
  prefix: string
  run: (format: ExportFormat, options: { includeDataMatrixImage?: boolean }) => Promise<Response>
  /** Assets only: offer Data Matrix images inside the PDF. */
  extra?: 'datamatrix'
}) {
  const { t } = useTranslation()
  const message = useErrorMessage()
  const id = useId()
  const ref = useRef<HTMLDivElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState<ExportFormat | null>(null)
  const [withMatrix, setWithMatrix] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])

  async function go(format: ExportFormat) {
    setBusy(format)
    setError(null)
    try {
      const res = await run(format, { includeDataMatrixImage: format === 'pdf' && withMatrix ? true : undefined })
      await saveExport(res, prefix, format === 'pdf' ? 'pdf' : 'xlsx')
      setOpen(false)
    } catch (e) {
      setError(message(e))
    } finally {
      setBusy(null)
    }
  }

  return (
    <div
      ref={ref}
      className="sm:relative"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          setOpen(false)
          toggle.current?.focus()
        }
      }}
      onBlur={(e) => {
        if (!ref.current?.contains(e.relatedTarget as Node | null)) setOpen(false)
      }}
    >
      <button ref={toggle} type="button" className="btn" aria-expanded={open} aria-controls={`${id}-menu`} onClick={() => setOpen((o) => !o)}>
        {busy ? <LoaderCircle size={15} className="animate-spin" aria-hidden /> : <Download size={15} aria-hidden />}
        {t('export.button')}
        <ChevronDown size={14} aria-hidden />
      </button>
      {open && (
        <div id={`${id}-menu`} className="z-20 mt-1 rounded-md border border-rule bg-label p-2 shadow-[var(--shadow-label)] max-sm:fixed max-sm:inset-x-4 sm:absolute sm:right-0 sm:w-64">
          <p className="px-2 pb-2 text-xs text-ink-2">{t('export.hint')}</p>
          <button type="button" className="btn btn-ghost w-full justify-start" disabled={!!busy} onClick={() => go('pdf')}>
            {t('export.pdf')}
          </button>
          <button type="button" className="btn btn-ghost w-full justify-start" disabled={!!busy} onClick={() => go('excel')}>
            {t('export.excel')}
          </button>
          {extra === 'datamatrix' && (
            <label className="mt-1 flex items-center gap-2 border-t border-rule px-2 pt-2 text-sm">
              <input type="checkbox" className="size-4 accent-ink" checked={withMatrix} onChange={(e) => setWithMatrix(e.target.checked)} />
              {t('export.withMatrix')}
            </label>
          )}
        </div>
      )}
      {error && (
        <p role="alert" className="z-20 mt-1 rounded-md bg-danger-tint px-3 py-2 text-sm text-danger max-sm:fixed max-sm:inset-x-4 sm:absolute sm:right-0 sm:w-64">
          {error}
        </p>
      )}
    </div>
  )
}
