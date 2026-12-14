import { X } from 'lucide-react'
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

/**
 * Modal built on native <dialog>: focus is trapped, Esc closes, focus returns to the opener.
 * Render it only while open (`{open && <Dialog …/>}`).
 */
export function Dialog({
  title,
  onClose,
  children,
  footer,
  size = 'md',
}: {
  title: ReactNode
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  size?: 'sm' | 'md' | 'lg'
}) {
  const { t } = useTranslation()
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()

  useEffect(() => {
    const el = ref.current
    const opener = document.activeElement as HTMLElement | null
    el?.showModal()
    return () => {
      el?.close()
      // The opener can be gone (e.g. its row was deleted); fall back to the main region.
      if (opener?.isConnected) opener.focus()
      else document.getElementById('main')?.focus()
    }
  }, [])

  const width = size === 'sm' ? 'max-w-md' : size === 'lg' ? 'max-w-3xl' : 'max-w-xl'
  return (
    <dialog
      ref={ref}
      aria-labelledby={`${id}-title`}
      className={`m-auto w-[calc(100%-2rem)] ${width} rounded-lg border border-rule bg-label p-0 text-ink shadow-[var(--shadow-label)] backdrop:bg-ink/40`}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
    >
      <div className="flex max-h-[85dvh] flex-col">
        <div className="flex items-start justify-between gap-3 border-b border-rule px-5 py-3.5">
          <h2 id={`${id}-title`} className="text-lg font-semibold">
            {title}
          </h2>
          <button type="button" className="btn btn-ghost -mr-2 h-8 w-8 px-0" aria-label={t('common.close')} onClick={onClose}>
            <X size={17} />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-rule px-5 py-3">{footer}</div>}
      </div>
    </dialog>
  )
}
