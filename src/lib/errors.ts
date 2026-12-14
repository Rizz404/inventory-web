import { useTranslation } from 'react-i18next'
import { ApiError } from '@/api/client'

/** Human copy for an API failure; 403, 404, 429, 5xx and network errors get specific messages. */
export function useErrorMessage() {
  const { t } = useTranslation()
  return (error: unknown) => {
    if (error instanceof ApiError) {
      if (error.status === 429) return t('errors.tooMany')
      if (error.status === 403) return t('errors.forbidden')
      if (error.status === 404) return t('errors.notFound')
      if (error.status >= 500) return t('errors.server')
      return error.message
    }
    if (error instanceof TypeError) return t('errors.network')
    return error instanceof Error ? error.message : String(error)
  }
}
