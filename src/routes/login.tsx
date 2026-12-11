import { zodResolver } from '@hookform/resolvers/zod'
import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { ArrowRight, LoaderCircle } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { ApiError } from '@/api/client'
import { auth } from '@/auth'
import { Field } from '@/components/Field'
import { LabelMark } from '@/components/LabelMark'
import { LanguageSelect } from '@/components/LanguageSelect'
import { SampleMatrix, ThermalLabel } from '@/components/ThermalLabel'

export const Route = createFileRoute('/login')({
  validateSearch: (s: Record<string, unknown>): { redirect?: string } => ({
    redirect: typeof s.redirect === 'string' && s.redirect.startsWith('/') ? s.redirect : undefined,
  }),
  beforeLoad: async () => {
    if (await auth.ensure()) throw redirect({ to: '/' })
  },
  component: LoginPage,
})

const DEMO_EMAIL = import.meta.env.VITE_DEMO_EMAIL as string | undefined
const DEMO_PASSWORD = import.meta.env.VITE_DEMO_PASSWORD as string | undefined

const schema = z.object({
  email: z.email(),
  password: z.string().min(5),
})
type Form = z.infer<typeof schema>

function LoginPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { redirect: back } = Route.useSearch()
  const [error, setError] = useState<string | null>(null)
  const form = useForm<Form>({ resolver: zodResolver(schema), defaultValues: { email: '', password: '' } })
  const { errors, isSubmitting } = form.formState

  async function onSubmit(values: Form) {
    setError(null)
    try {
      await auth.login(values.email, values.password)
      await navigate({ to: back ?? '/' })
    } catch (e) {
      setError(e instanceof ApiError && e.status < 500 ? t('auth.invalid') : (e as Error).message)
    }
  }

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_minmax(28rem,36rem)]">
      <section className="hidden bg-kraft-200 p-10 text-kraft-ink lg:flex lg:flex-col lg:justify-between">
        <div className="flex items-center gap-2 font-semibold">
          <LabelMark />
          {t('app.name')}
        </div>
        <div className="max-w-md">
          <p className="text-3xl leading-tight font-semibold tracking-tight text-balance">{t('auth.subtitle')}</p>
          {/* Synthetic specimen: illustrates the label language, not real inventory. */}
          <figure className="mt-10 -rotate-1 [--perf-bg:var(--color-kraft-200)]">
            <ThermalLabel
              tag="FJ-LAP-0142"
              name="ThinkPad T14 Gen 4"
              matrix={<SampleMatrix seed="FJ-LAP-0142" />}
              meta={
                <span className="code inline-flex items-center gap-1.5">
                  WH-A/F2 <ArrowRight size={14} aria-label="to" /> HQ-3F
                </span>
              }
              sticker={<span className="rounded-sm bg-ledger-tint px-1.5 py-0.5 text-xs font-semibold text-ledger">Active</span>}
            />
            <figcaption className="mt-3 rotate-1 text-sm">{t('auth.sampleLabel')}</figcaption>
          </figure>
        </div>
        <p className="text-sm">{t('app.demo')}</p>
      </section>

      <main className="flex flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 font-semibold lg:invisible">
            <LabelMark />
            {t('app.name')}
          </span>
          <LanguageSelect />
        </div>

        <div className="mx-auto w-full max-w-sm pt-12 pb-10 sm:my-auto sm:pt-10">
          <h1 className="text-2xl font-semibold">{t('auth.title')}</h1>
          <p className="mt-1 text-ink-2 lg:hidden">{t('auth.subtitle')}</p>

          <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="mt-8 space-y-4">
            <Field label={t('auth.email')} error={errors.email && t('validation.email')}>
              <input type="email" autoComplete="username" className="field" {...form.register('email')} />
            </Field>
            <Field label={t('auth.password')} error={errors.password && t('validation.min', { count: 5 })}>
              <input type="password" autoComplete="current-password" className="field" {...form.register('password')} />
            </Field>

            {error && (
              <p role="alert" className="rounded-md bg-danger-tint px-3 py-2 text-sm text-danger">
                {error}
              </p>
            )}

            <button type="submit" className="btn btn-primary h-10 w-full" disabled={isSubmitting}>
              {isSubmitting && <LoaderCircle size={16} className="animate-spin" aria-hidden />}
              {t('auth.submit')}
            </button>
          </form>

          {DEMO_EMAIL && DEMO_PASSWORD && (
            <div className="mt-6 flex items-center justify-between gap-3 rounded-md border border-dashed border-rule-strong px-3 py-2.5 text-sm">
              <span>
                <span className="block text-ink-2">{t('auth.demoHint')}</span>
                <span className="font-medium">{DEMO_EMAIL}</span>
              </span>
              <button
                type="button"
                className="btn h-8"
                onClick={() => {
                  form.setValue('email', DEMO_EMAIL)
                  form.setValue('password', DEMO_PASSWORD)
                }}
              >
                {t('auth.useDemo')}
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
