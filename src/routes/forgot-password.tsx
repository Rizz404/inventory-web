import { zodResolver } from '@hookform/resolvers/zod'
import { createFileRoute, Link, redirect } from '@tanstack/react-router'
import { ArrowLeft, LoaderCircle } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { ApiError } from '@/api/client'
import { api } from '@/api/resources'
import { auth } from '@/auth'
import { AuthLayout, FormAlert } from '@/components/AuthLayout'
import { Field } from '@/components/Field'
import { useErrorMessage } from '@/lib/errors'

export const Route = createFileRoute('/forgot-password')({
  validateSearch: (s: Record<string, unknown>): { email?: string } => ({
    email: typeof s.email === 'string' ? s.email : undefined,
  }),
  beforeLoad: async () => {
    if (await auth.ensure()) throw redirect({ to: '/' })
  },
  component: ForgotPasswordPage,
})

type Step = { name: 'email' } | { name: 'code'; email: string } | { name: 'password'; email: string; code: string } | { name: 'done' }

function ForgotPasswordPage() {
  const { t } = useTranslation()
  const { email } = Route.useSearch()
  const [step, setStep] = useState<Step>({ name: 'email' })

  return (
    <AuthLayout>
      <Link to="/login" className="mb-6 inline-flex items-center gap-1.5 text-sm text-ink-2 hover:text-ink">
        <ArrowLeft size={15} aria-hidden />
        {t('reset.back')}
      </Link>
      <h1 className="text-2xl font-semibold">{t('reset.title')}</h1>
      <div className="mt-6">
        {step.name === 'email' && <EmailStep initial={email} onSent={(e) => setStep({ name: 'code', email: e })} />}
        {step.name === 'code' && (
          <CodeStep email={step.email} onVerified={(code) => setStep({ name: 'password', email: step.email, code })} onBack={() => setStep({ name: 'email' })} />
        )}
        {step.name === 'password' && (
          <PasswordStep email={step.email} code={step.code} onDone={() => setStep({ name: 'done' })} onExpired={() => setStep({ name: 'code', email: step.email })} />
        )}
        {step.name === 'done' && (
          <div className="space-y-4">
            <FormAlert tone="ok">{t('reset.done')}</FormAlert>
            <Link to="/login" className="btn btn-primary h-10 w-full">
              {t('auth.submit')}
            </Link>
          </div>
        )}
      </div>
    </AuthLayout>
  )
}

const emailSchema = z.object({ email: z.email() })

function EmailStep({ initial, onSent }: { initial?: string; onSent: (email: string) => void }) {
  const { t } = useTranslation()
  const message = useErrorMessage()
  const [error, setError] = useState<string | null>(null)
  const form = useForm<{ email: string }>({ resolver: zodResolver(emailSchema), defaultValues: { email: initial ?? '' } })
  const { errors, isSubmitting } = form.formState

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={form.handleSubmit(async ({ email }) => {
        setError(null)
        try {
          await api.auth.forgotPassword(email)
          onSent(email)
        } catch (e) {
          setError(message(e))
        }
      })}
    >
      <p className="text-ink-2">{t('reset.emailStep')}</p>
      <Field label={t('auth.email')} error={errors.email && t('validation.email')}>
        <input type="email" autoComplete="username" className="field" autoFocus {...form.register('email')} />
      </Field>
      {error && <FormAlert>{error}</FormAlert>}
      <button type="submit" className="btn btn-primary h-10 w-full" disabled={isSubmitting}>
        {isSubmitting && <LoaderCircle size={16} className="animate-spin" aria-hidden />}
        {t('reset.send')}
      </button>
    </form>
  )
}

const codeSchema = z.object({ code: z.string().regex(/^\d{6}$/) })

function CodeStep({ email, onVerified, onBack }: { email: string; onVerified: (code: string) => void; onBack: () => void }) {
  const { t } = useTranslation()
  const message = useErrorMessage()
  const [error, setError] = useState<string | null>(null)
  const [resent, setResent] = useState(false)
  const form = useForm<{ code: string }>({ resolver: zodResolver(codeSchema), defaultValues: { code: '' } })
  const { errors, isSubmitting } = form.formState

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={form.handleSubmit(async ({ code }) => {
        setError(null)
        try {
          const res = await api.auth.verifyResetCode(email, code)
          if (res.data.valid) onVerified(code)
          else setError(t('reset.wrongCode'))
        } catch (e) {
          setError(e instanceof ApiError && e.status === 400 ? t('reset.wrongCode') : message(e))
        }
      })}
    >
      <FormAlert tone="ok">{t('reset.sent', { email })}</FormAlert>
      <Field label={t('reset.code')} error={errors.code && t('reset.codeInvalid')}>
        <input
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          className="field code text-lg tracking-[0.3em]"
          autoFocus
          {...form.register('code', { setValueAs: (v: string) => v.replace(/\D/g, '') })}
        />
      </Field>
      {error && <FormAlert>{error}</FormAlert>}
      <button type="submit" className="btn btn-primary h-10 w-full" disabled={isSubmitting}>
        {isSubmitting && <LoaderCircle size={16} className="animate-spin" aria-hidden />}
        {t('reset.verify')}
      </button>
      <div className="flex flex-wrap justify-between gap-2 text-sm">
        <button type="button" className="text-ink-2 underline hover:text-ink" onClick={onBack}>
          {t('reset.changeEmail')}
        </button>
        <button
          type="button"
          className="text-ink-2 underline hover:text-ink disabled:no-underline disabled:opacity-60"
          disabled={resent}
          onClick={async () => {
            setError(null)
            try {
              await api.auth.forgotPassword(email)
              setResent(true)
            } catch (e) {
              setError(message(e))
            }
          }}
        >
          {t('reset.resend')}
        </button>
      </div>
    </form>
  )
}

const passwordSchema = z
  .object({ newPassword: z.string().min(8).max(72), confirm: z.string() })
  .refine((v) => v.newPassword === v.confirm, { path: ['confirm'], message: 'mismatch' })

function PasswordStep({ email, code, onDone, onExpired }: { email: string; code: string; onDone: () => void; onExpired: () => void }) {
  const { t } = useTranslation()
  const message = useErrorMessage()
  const [error, setError] = useState<string | null>(null)
  const form = useForm<{ newPassword: string; confirm: string }>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { newPassword: '', confirm: '' },
  })
  const { errors, isSubmitting } = form.formState

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={form.handleSubmit(async ({ newPassword }) => {
        setError(null)
        try {
          await api.auth.resetPassword({ email, code, newPassword })
          onDone()
        } catch (e) {
          if (e instanceof ApiError && e.status === 400 && e.fields.length === 0) onExpired()
          else setError(message(e))
        }
      })}
    >
      <input type="email" autoComplete="username" value={email} readOnly hidden />
      <Field label={t('reset.newPassword')} error={errors.newPassword && t('validation.min', { count: 8 })}>
        <input type="password" autoComplete="new-password" className="field" autoFocus {...form.register('newPassword')} />
      </Field>
      <Field label={t('reset.confirm')} error={errors.confirm && t('profile.passwordMismatch')}>
        <input type="password" autoComplete="new-password" className="field" {...form.register('confirm')} />
      </Field>
      {error && <FormAlert>{error}</FormAlert>}
      <button type="submit" className="btn btn-primary h-10 w-full" disabled={isSubmitting}>
        {isSubmitting && <LoaderCircle size={16} className="animate-spin" aria-hidden />}
        {t('reset.save')}
      </button>
    </form>
  )
}
