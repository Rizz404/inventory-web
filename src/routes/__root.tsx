import type { QueryClient } from '@tanstack/react-query'
import { createRootRouteWithContext, Link, Outlet } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: Outlet,
  notFoundComponent: NotFound,
})

function NotFound() {
  const { t } = useTranslation()
  return (
    <div className="grid min-h-[60dvh] place-items-center p-6 text-center">
      <div>
        <p className="code text-4xl font-bold">404</p>
        <h1 className="mt-2 text-xl font-semibold">{t('common.notFound')}</h1>
        <Link to="/" className="btn mt-5">
          {t('common.toDashboard')}
        </Link>
      </div>
    </div>
  )
}
