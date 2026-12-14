import { LoaderCircle } from 'lucide-react'
import type { ReactNode } from 'react'
import { FormProvider, type FieldValues, type SubmitHandler, type UseFormReturn } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Dialog } from './Dialog'

/**
 * Dialog holding a react-hook-form form: provides the form context (for TranslationFields and
 * friends), a sticky footer with Cancel/Save, and a form-level error alert.
 */
export function FormDialog<TIn extends FieldValues, TOut extends FieldValues = TIn>({
  title,
  form,
  onSubmit,
  onClose,
  error,
  submitLabel,
  children,
  size = 'lg',
  footerNote,
}: {
  title: ReactNode
  form: UseFormReturn<TIn, unknown, TOut>
  onSubmit: SubmitHandler<TOut>
  onClose: () => void
  error?: string | null
  submitLabel?: string
  children: ReactNode
  size?: 'sm' | 'md' | 'lg'
  footerNote?: ReactNode
}) {
  const { t } = useTranslation()
  const busy = form.formState.isSubmitting
  const formId = `form-${String(title).replace(/\W+/g, '-').toLowerCase()}`
  return (
    <Dialog
      title={title}
      size={size}
      onClose={busy ? () => {} : onClose}
      footer={
        <>
          {footerNote && <span className="mr-auto self-center text-xs text-ink-2">{footerNote}</span>}
          <button type="button" className="btn" onClick={onClose} disabled={busy}>
            {t('common.cancel')}
          </button>
          <button type="submit" form={formId} className="btn btn-primary" disabled={busy}>
            {busy && <LoaderCircle size={15} className="animate-spin" aria-hidden />}
            {submitLabel ?? t('common.save')}
          </button>
        </>
      }
    >
      <FormProvider {...form}>
        <form id={formId} noValidate onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          {children}
          {error && (
            <p role="alert" className="rounded-md bg-danger-tint px-3 py-2 text-sm text-danger">
              {error}
            </p>
          )}
        </form>
      </FormProvider>
    </Dialog>
  )
}
