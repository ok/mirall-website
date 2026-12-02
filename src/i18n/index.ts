import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import core from 'virtual:copy/core'

/**
 * The browser starts with the core copy only. A route that needs more names its parts
 * in src/routes.ts, and they are loaded with it (src/i18n/loadCopy.ts). The prerender
 * loads everything instead, through ./resources.
 */
const resources = { en: { translation: core } }

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false,
    },
  })

export default i18n
