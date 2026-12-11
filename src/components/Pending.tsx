import { useTranslation } from 'react-i18next'
import type { Messages } from '@/i18n/en'
import { PageHeader } from './PageHeader'

// shortcut: placeholder for routes whose feature page is not built yet; each feature step replaces one.
export function Pending({ title }: { title: keyof Messages['nav'] }) {
  const { t } = useTranslation()
  return (
    <>
      <PageHeader title={t(`nav.${title}`)} />
      <div className="panel p-8 text-ink-2">{t('common.loading')}</div>
    </>
  )
}
