import { zodResolver } from '@hookform/resolvers/zod'
import { createFileRoute, Link, redirect, useNavigate } from '@tanstack/react-router'
import { LoaderCircle } from 'lucide-react'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { ApiError } from '@/api/client'
import { auth } from '@/auth'
import { AuthLayout, FormAlert } from '@/components/AuthLayout'
import { RoleChip } from '@/components/Chip'
import { Field } from '@/components/Field'
import { parseDemoAccounts } from '@/lib/demo'
import { useErrorMessage } from '@/lib/errors'

export const Route = createFileRoute('/login')({
  validateSearch: (s: Record<string, unknown>): { redirect?: string; email?: string } => ({
    redirect: typeof s.redirect === 'string' && s.redirect.startsWith('/') ? s.redirect : undefined,
    email: typeof s.email === 'string' ? s.email : undefined,
  }),
  beforeLoad: async () => {
    if (await auth.ensure()) throw redirect({ to: '/' })
  },
  component: LoginPage,
})

// Build-time config: emails (and roles) of the seeded demo users. Hidden while empty.
const DEMO = parseDemoAccounts(import.meta.env.VITE_DEMO_ACCOUNTS as string | undefined)

const schema = z.object({
  email: z.email(),
  password: z.string().min(5),
})
type Form = z.infer<typeof schema>

function LoginPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const message = useErrorMessage()
  const { redirect: back, email } = Route.useSearch()
  const [error, setError] = useState<string | null>(null)
  const form = useForm<Form>({ resolver: zodResolver(schema), defaultValues: { email: email ?? '', password: '' } })
  const { errors, isSubmitting } = form.formState
  const typedEmail = useWatch({ control: form.control, name: 'email' })

  async function onSubmit(values: Form) {
    setError(null)
    try {
      await auth.login(values.email, values.password)
      await navigate({ to: back ?? '/' })
    } catch (e) {
      // 429 = rate limit (20 failed attempts per minute per IP); other 4xx = bad credentials.
      setError(e instanceof ApiError && e.status !== 429 && e.status < 500 ? t('auth.invalid') : message(e))
    }
  }

  return (
    <AuthLayout>
      <h1 className="text-2xl font-semibold">{t('auth.title')}</h1>
      <p className="mt-1 text-ink-2 lg:hidden">{t('auth.subtitle')}</p>

      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="mt-8 space-y-4">
        <Field label={t('auth.email')} error={errors.email && t('validation.email')}>
          <input type="email" autoComplete="username" className="field" {...form.register('email')} />
        </Field>
        <Field label={t('auth.password')} error={errors.password && t('validation.min', { count: 5 })}>
          <input type="password" autoComplete="current-password" className="field" {...form.register('password')} />
        </Field>

        {error && <FormAlert>{error}</FormAlert>}

        <button type="submit" className="btn btn-primary h-10 w-full" disabled={isSubmitting}>
          {isSubmitting && <LoaderCircle size={16} className="animate-spin" aria-hidden />}
          {t('auth.submit')}
        </button>
        <p className="text-center text-sm">
          <Link to="/forgot-password" search={{ email: typedEmail || undefined }} className="text-ink-2 underline hover:text-ink">
            {t('auth.forgot')}
          </Link>
        </p>
      </form>

      {DEMO.length > 0 && (
        <section aria-labelledby="demo-accounts" className="mt-8 rounded-md border border-dashed border-rule-strong p-3 text-sm">
          <h2 id="demo-accounts" className="font-semibold">
            {t('demo.title')}
          </h2>
          <p className="mt-0.5 text-ink-2">{t('demo.synthetic')}</p>
          <ul className="mt-3 space-y-2">
            {DEMO.map((d) => (
              <li key={d.email} className="flex items-center gap-2">
                {d.role && <RoleChip value={d.role} />}
                <span className="min-w-0 flex-1 truncate">{d.email}</span>
                <button
                  type="button"
                  className="btn h-8"
                  aria-label={`${t('demo.use')} ${d.email}`}
                  onClick={() => {
                    form.setValue('email', d.email, { shouldValidate: true })
                    if (d.password) form.setValue('password', d.password, { shouldValidate: true })
                    else form.setFocus('password')
                  }}
                >
                  {t('demo.use')}
                </button>
              </li>
            ))}
          </ul>
          {DEMO.some((d) => !d.password) && <p className="mt-3 text-xs text-ink-2">{t('demo.passwordHint')}</p>}
        </section>
      )}
    </AuthLayout>
  )
}
