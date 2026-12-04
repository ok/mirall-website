import en from './locales/en.json'
import studiosDocs from './locales/studios-docs.en.json'
import studiosChangelog from './locales/studios-changelog.en.json'

/**
 * The strings both the client (./index.ts) and the prerender (src/entry-server.tsx) load. The
 * Mirall for Studios docs and changelog keep their own files, so they change without touching the app docs.
 */
export const resources = {
  en: { translation: { ...en, studiosDocs, studiosChangelog } },
}
