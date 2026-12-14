import { createFileRoute } from '@tanstack/react-router'
import { LoaderCircle, ScanLine } from 'lucide-react'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '@/api/resources'
import { requireRole } from '@/auth'
import { FormAlert } from '@/components/AuthLayout'
import { PageHeader } from '@/components/PageHeader'
import { lookUpTag, toScanEntry, type Lookup } from '@/features/scan/lookup'
import { ScanResultCard } from '@/features/scan/ScanResultCard'
import { useErrorMessage } from '@/lib/errors'
import { useInvalidate } from '@/lib/mutations'

export const Route = createFileRoute('/_app/scan')({
  beforeLoad: requireRole('scan.use'),
  component: ScanPage,
})

function ScanPage() {
  const { t } = useTranslation()
  const message = useErrorMessage()
  const invalidate = useInvalidate()
  const input = useRef<HTMLInputElement>(null)
  const [tag, setTag] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lookup, setLookup] = useState<Lookup | null>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const l = await lookUpTag(tag)
      setLookup(l)
      // Every lookup is logged (SCAN-2); a failed log must not hide the result.
      api.scanLogs
        .create(toScanEntry(l, 'MANUAL_INPUT'))
        .then(() => invalidate('scanLogs'))
        .catch(() => {})
      setTag('')
    } catch (err) {
      setError(message(err))
    } finally {
      setBusy(false)
      input.current?.focus()
    }
  }

  return (
    <>
      <PageHeader title={t('nav.scan')}>{t('scan.manualHint')}</PageHeader>
      <div className="grid max-w-3xl gap-6 lg:grid-cols-2">
        <form onSubmit={submit} className="panel h-fit space-y-4 p-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">{t('scan.tag')}</span>
            <input
              ref={input}
              className="field code h-11 text-lg uppercase"
              value={tag}
              onChange={(e) => setTag(e.target.value)}
              autoFocus
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              enterKeyHint="search"
              placeholder="LAP-00001"
            />
          </label>
          {error && <FormAlert>{error}</FormAlert>}
          <button type="submit" className="btn btn-primary h-10" disabled={busy || !tag.trim()}>
            {busy ? <LoaderCircle size={16} className="animate-spin" aria-hidden /> : <ScanLine size={16} aria-hidden />}
            {t('scan.lookUp')}
          </button>
          <p className="text-xs text-ink-2">{t('scan.logged')}</p>
        </form>
        <div aria-live="polite">{lookup && <ScanResultCard key={`${lookup.tag}-${lookup.result}`} lookup={lookup} />}</div>
      </div>
    </>
  )
}
