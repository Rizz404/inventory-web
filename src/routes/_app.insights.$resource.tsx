import { createFileRoute, Link, notFound, redirect } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { lazy, Suspense } from 'react'
import { useTranslation } from 'react-i18next'
import { auth } from '@/auth'
import { PageHeader } from '@/components/PageHeader'
import { Skeleton } from '@/components/QueryState'
import { can, type Permission } from '@/permissions'

// Each resource's statistics page: who may open it and where its list lives.
const RESOURCES = {
  assets: { permission: 'assets.statistics', list: '/assets', title: 'nav.allAssets' },
  users: { permission: 'users.view', list: '/users', title: 'nav.users' },
  categories: { permission: 'categories.view', list: '/categories', title: 'nav.categories' },
  locations: { permission: 'locations.view', list: '/locations', title: 'nav.locations' },
  'scan-logs': { permission: 'scanLogs.view', list: '/scan-logs', title: 'nav.scanLogs' },
  movements: { permission: 'movements.view', list: '/movements', title: 'nav.movements' },
  issues: { permission: 'issues.triage', list: '/issues', title: 'nav.issues' },
  maintenance: { permission: 'maintenance.view', list: '/maintenance', title: 'nav.maintenance' },
  notifications: { permission: 'notifications.statistics', list: '/notifications', title: 'nav.notifications' },
} as const satisfies Record<string, { permission: Permission; list: string; title: string }>

type Resource = keyof typeof RESOURCES

// Recharts (and Leaflet for scans) load only when an overview is opened.
const Panels = lazy(() => import('@/features/insights/ResourceInsights'))

export const Route = createFileRoute('/_app/insights/$resource')({
  beforeLoad: ({ params }) => {
    const meta = RESOURCES[params.resource as Resource]
    if (!meta) throw notFound()
    if (!can(auth.user?.role, meta.permission)) throw redirect({ to: '/' })
  },
  component: InsightsPage,
})

function InsightsPage() {
  const { t } = useTranslation()
  const { resource } = Route.useParams()
  const meta = RESOURCES[resource as Resource]
  return (
    <>
      <Link to={meta.list} className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink-2 hover:text-ink">
        <ArrowLeft size={15} aria-hidden />
        {t(meta.title)}
      </Link>
      <PageHeader title={`${t(meta.title)}: ${t('insights.tab')}`} />
      <Suspense fallback={<Skeleton rows={8} />}>
        <Panels resource={resource as Resource} />
      </Suspense>
    </>
  )
}
