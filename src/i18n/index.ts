import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { setApiLanguage } from '@/api/client'
import { LANGS, type LangCode } from '@/api/types'
import en, { type Messages } from './en'

const STORAGE_KEY = 'inv.lang'

/** Map any stored or browser tag (en, ja-JP, id) onto the three supported codes. */
export function pickLang(tag: string | null | undefined): LangCode {
  const base = tag?.toLowerCase().slice(0, 2)
  return LANGS.find((l) => l.toLowerCase().startsWith(base ?? '-')) ?? 'en-US'
}

const initial = pickLang(localStorage.getItem(STORAGE_KEY) ?? navigator.language)

// English ships with the app as the fallback; Indonesian and Japanese load when selected.
const loaders: Record<Exclude<LangCode, 'en-US'>, () => Promise<{ default: Messages }>> = {
  'id-ID': () => import('./id'),
  'ja-JP': () => import('./ja'),
}

async function ensureLoaded(lang: LangCode) {
  if (lang === 'en-US' || i18n.hasResourceBundle(lang, 'translation')) return
  i18n.addResourceBundle(lang, 'translation', (await loaders[lang]()).default)
}

/** Resolves once the initial language is ready; main.tsx waits for it before the first render. */
export const i18nReady = i18n
  .use(initReactI18next)
  .init({
    lng: 'en-US',
    fallbackLng: 'en-US',
    resources: { 'en-US': { translation: en } },
    interpolation: { escapeValue: false },
  })
  .then(() => ensureLoaded(initial))
  .then(() => i18n.changeLanguage(initial))
  // A language chunk that fails to load (offline, stale deploy) falls back to English instead of a blank page.
  .catch(() => {
    apply('en-US')
    return i18n.changeLanguage('en-US')
  })

function apply(lang: string) {
  setApiLanguage(lang)
  document.documentElement.lang = lang
}
apply(initial)

let requested: LangCode = initial

export async function setLanguage(lang: LangCode) {
  requested = lang
  await ensureLoaded(lang)
  // A newer choice made while this bundle loaded wins.
  if (requested !== lang) return
  localStorage.setItem(STORAGE_KEY, lang)
  apply(lang)
  return i18n.changeLanguage(lang)
}

declare module 'i18next' {
  interface CustomTypeOptions {
    resources: { translation: typeof en }
  }
}

export default i18n
