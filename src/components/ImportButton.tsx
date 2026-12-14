import { FileSpreadsheet } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { useTranslation } from 'react-i18next'

// The wizard (and SheetJS behind it) loads only when the dialog opens.
const Importers = lazy(() => import('@/features/import/Importers'))

export type ImportKind = 'locations' | 'categories' | 'users' | 'assets' | 'records' | 'issues'

/** "Import" header action that opens the spreadsheet import wizard for one resource. */
export function ImportButton({ kind }: { kind: ImportKind }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className="btn" onClick={() => setOpen(true)}>
        <FileSpreadsheet size={15} aria-hidden />
        {t('importer.open')}
      </button>
      {open && (
        <Suspense fallback={null}>
          <Importers kind={kind} onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </>
  )
}
