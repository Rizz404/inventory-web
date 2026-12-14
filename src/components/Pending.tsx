import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import type { Messages } from '@/i18n/en'
import { PageHeader } from './PageHeader'

// shortcut: placeholder for routes whose feature page is not built yet; each feature step replaces one.
export function Pending({ title }: { title: keyof Messages['nav'] }) {
  const { t } = useTranslation()
  return (
    <>
      <PageHeader title={t(`nav.${title}`)} />
      <div className="panel p-8">
        <p className="font-semibold">{t('common.notAvailable')}</p>
        <p className="mt-1 text-ink-2">{t('common.notAvailableHint')}</p>
        <Link to="/" className="btn mt-5">
          {t('common.toDashboard')}
        </Link>
      </div>
    </>
  )
}
