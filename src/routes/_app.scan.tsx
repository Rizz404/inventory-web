import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { LoaderCircle, ScanLine } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ApiError } from '@/api/client'
import { api } from '@/api/resources'
import { requireRole } from '@/auth'
import { FormAlert } from '@/components/AuthLayout'
import { PageHeader } from '@/components/PageHeader'
import { useErrorMessage } from '@/lib/errors'

export const Route = createFileRoute('/_app/scan')({
  beforeLoad: requireRole('scan.use'),
  component: ScanPage,
})

function ScanPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const message = useErrorMessage()
  const [tag, setTag] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function lookUp(e: React.FormEvent) {
    e.preventDefault()
    // Generated tags are uppercase and the API lookup is case-sensitive.
    const value = tag.trim().toUpperCase()
    if (!value) return
    setBusy(true)
    setError(null)
    try {
      const res = await api.assets.byTag(value)
      await navigate({ to: '/assets/$id', params: { id: res.data.id } })
    } catch (err) {
      setError(err instanceof ApiError && err.status === 404 ? t('scan.notFound', { tag: value }) : message(err))
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader title={t('nav.scan')}>{t('scan.manualHint')}</PageHeader>
      <form onSubmit={lookUp} className="panel max-w-lg space-y-4 p-4">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium">{t('scan.tag')}</span>
          <input
            className="field code h-11 text-lg uppercase"
            value={tag}
            onChange={(e) => setTag(e.target.value)}
            autoFocus
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            placeholder="LAP-00001"
          />
        </label>
        {error && <FormAlert>{error}</FormAlert>}
        <button type="submit" className="btn btn-primary h-10" disabled={busy || !tag.trim()}>
          {busy ? <LoaderCircle size={16} className="animate-spin" aria-hidden /> : <ScanLine size={16} aria-hidden />}
          {t('scan.lookUp')}
        </button>
      </form>
    </>
  )
}
