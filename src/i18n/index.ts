import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { setApiLanguage } from '@/api/client'
import { LANGS, type LangCode } from '@/api/types'
import en from './en'
import id from './id'
import ja from './ja'

const STORAGE_KEY = 'inv.lang'

/** Map any stored or browser tag (en, ja-JP, id) onto the three supported codes. */
export function pickLang(tag: string | null | undefined): LangCode {
  const base = tag?.toLowerCase().slice(0, 2)
  return LANGS.find((l) => l.toLowerCase().startsWith(base ?? '-')) ?? 'en-US'
}

const initial = pickLang(localStorage.getItem(STORAGE_KEY) ?? navigator.language)

i18n.use(initReactI18next).init({
  lng: initial,
  fallbackLng: 'en-US',
  resources: { 'en-US': { translation: en }, 'id-ID': { translation: id }, 'ja-JP': { translation: ja } },
  interpolation: { escapeValue: false },
})

function apply(lang: string) {
  setApiLanguage(lang)
  document.documentElement.lang = lang
}
apply(initial)

export function setLanguage(lang: LangCode) {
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
