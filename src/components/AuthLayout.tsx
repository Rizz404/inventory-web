import { ArrowRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { LabelMark } from './LabelMark'
import { LanguageSelect } from './LanguageSelect'
import { SampleMatrix, ThermalLabel } from './ThermalLabel'

/** Kraft panel with the sample label on the left, form column on the right (sign-in and reset). */
export function AuthLayout({ children }: { children: ReactNode }) {
  const { t } = useTranslation()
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
                  WH-A/F2 <ArrowRight size={14} aria-label={t('movement.to')} /> HQ-3F
                </span>
              }
              sticker={<span className="rounded-sm bg-ledger-tint px-1.5 py-0.5 text-xs font-semibold text-ledger">{t('assetStatus.Active')}</span>}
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
        <div className="mx-auto w-full max-w-sm pt-12 pb-10 sm:my-auto sm:pt-10">{children}</div>
      </main>
    </div>
  )
}

export function FormAlert({ children, tone = 'danger' }: { children: ReactNode; tone?: 'danger' | 'ok' }) {
  return (
    <p
      role={tone === 'danger' ? 'alert' : 'status'}
      className={`rounded-md px-3 py-2 text-sm ${tone === 'danger' ? 'bg-danger-tint text-danger' : 'bg-ledger-tint text-ledger'}`}
    >
      {children}
    </p>
  )
}
