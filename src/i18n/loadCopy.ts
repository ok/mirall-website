import i18n from 'i18next'
import type { CopyPart } from './copyParts'

// One import() per part, spelled out so the bundler can see each one and give it its
// own chunk. The `satisfies` makes a part added to copyParts.ts a type error here
// until it has a loader.
const loaders = {
  docsHub: () => import('virtual:copy/docsHub'),
  docsTutorials: () => import('virtual:copy/docsTutorials'),
  docsGuides: () => import('virtual:copy/docsGuides'),
  docsReference: () => import('virtual:copy/docsReference'),
  docsExplanation: () => import('virtual:copy/docsExplanation'),
  changelog: () => import('virtual:copy/changelog'),
  downloadPages: () => import('virtual:copy/downloadPages'),
  support: () => import('virtual:copy/support'),
  contact: () => import('virtual:copy/contact'),
  privacy: () => import('virtual:copy/privacy'),
  impressum: () => import('virtual:copy/impressum'),
  security: () => import('virtual:copy/security'),
  studios: () => import('virtual:copy/studios'),
  studiosDocs: () => import('virtual:copy/studiosDocs'),
  studiosChangelog: () => import('virtual:copy/studiosChangelog'),
} satisfies Record<CopyPart, () => Promise<{ default: Record<string, unknown> }>>

/** Fetches a part of the copy and merges it into the strings the page already has. */
export async function loadCopy(part: CopyPart): Promise<void> {
  const { default: copy } = await loaders[part]()
  i18n.addResourceBundle('en', 'translation', copy, true, true)
}
