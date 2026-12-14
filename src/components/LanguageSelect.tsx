import { useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { LANGS, type LangCode } from '@/api/types'
import { setLanguage } from '@/i18n'
import { LANG_NAMES as NAMES } from '@/i18n/names'


export function LanguageSelect({ className = '' }: { className?: string }) {
  const { t, i18n } = useTranslation()
  const queryClient = useQueryClient()
  return (
    <select
      aria-label={t('shell.language')}
      value={i18n.language}
      onChange={async (e) => {
        await setLanguage(e.target.value as LangCode)
        // API returns translated names per Accept-Language, so cached data is stale.
        queryClient.invalidateQueries()
      }}
      className={`field h-9 w-auto pr-8 ${className}`}
    >
      {LANGS.map((l) => (
        <option key={l} value={l} lang={l}>
          {NAMES[l]}
        </option>
      ))}
    </select>
  )
}
