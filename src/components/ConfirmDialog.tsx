import { LoaderCircle } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useErrorMessage } from '@/lib/errors'
import { Dialog } from './Dialog'

/** Destructive confirmation. Keeps itself open and shows the error if `onConfirm` rejects. */
export function ConfirmDialog({
  title,
  body,
  confirmLabel,
  onConfirm,
  onClose,
  danger = true,
}: {
  title: string
  body: ReactNode
  confirmLabel: string
  onConfirm: () => Promise<unknown>
  onClose: () => void
  danger?: boolean
}) {
  const { t } = useTranslation()
  const message = useErrorMessage()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function confirm() {
    setBusy(true)
    setError(null)
    try {
      await onConfirm()
      onClose()
    } catch (e) {
      setError(message(e))
      setBusy(false)
    }
  }

  return (
    <Dialog
      size="sm"
      title={title}
      onClose={busy ? () => {} : onClose}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose} disabled={busy}>
            {t('common.cancel')}
          </button>
          <button type="button" className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={confirm} disabled={busy}>
            {busy && <LoaderCircle size={15} className="animate-spin" aria-hidden />}
            {confirmLabel}
          </button>
        </>
      }
    >
      <div className="text-sm text-ink-2">{body}</div>
      {error && (
        <p role="alert" className="mt-3 rounded-md bg-danger-tint px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}
    </Dialog>
  )
}
