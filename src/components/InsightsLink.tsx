import { Link } from '@tanstack/react-router'
import { ChartColumn } from 'lucide-react'
import { useTranslation } from 'react-i18next'

/** Header action that opens a resource's statistics overview. */
export function InsightsLink({ resource }: { resource: string }) {
  const { t } = useTranslation()
  return (
    <Link to="/insights/$resource" params={{ resource }} className="btn">
      <ChartColumn size={15} aria-hidden />
      {t('insights.tab')}
    </Link>
  )
}
