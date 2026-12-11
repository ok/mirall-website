import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router'
import i18n from 'i18next'
import { I18nextProvider, initReactI18next } from 'react-i18next'
import { resources } from './i18n/resources'
import { splitCopy, type CopyPart } from './i18n/copyParts'
import { notFoundRoute, routes } from './routes'
import { AppRoutes } from './App'
import { articlePaths } from './components/docs/docSets'
import { changelogFeed, releasePaths } from './lib/changelog'
import { consoleRedirects, consoleRedirectTarget, entriesOf, entryPaths, studiosFeed as studiosFeedOf } from './lib/studiosChangelog'

/**
 * Deliberately does not import `./i18n` — that module installs
 * `i18next-browser-languagedetector`, which needs a browser. The language is
 * pinned instead: there is one locale, and a prerender has no navigator to
 * detect from.
 */
await i18n.use(initReactI18next).init({
  resources,
  lng: 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
})

/**
 * The client wraps these in `lazy()`; a prerender cannot, because
 * `renderToString` does not wait on suspended boundaries — it would emit the
 * `null` fallback and write an empty page that still passes a "file exists"
 * check. Resolving every module up front is what makes the output real.
 */
const components = new Map(
  await Promise.all(
    [...routes, notFoundRoute].map(async (r) => [r.path, (await r.load()).default] as const),
  ),
)

export function render(path: string): string {
  return renderToString(
    <StaticRouter location={path}>
      <AppRoutes components={components} />
    </StaticRouter>,
  )
}

const copy = resources.en.translation as Record<string, unknown>

/**
 * Every page to write, and the route that renders it. Most routes are one page; a docs
 * article route is one page per article in the copy, and the release route one per release.
 */
export const pages: Array<{ path: string; route: string }> = routes.flatMap((r) =>
  (r.articles ? articlePaths(copy, ...r.articles) : r.releases ? releasePaths(copy) : r.studiosEntries ? entryPaths(copy) : [r.path]).map((path) => ({
    path,
    route: r.path,
  })),
)

/** The changelog as an Atom feed; the prerender writes it to dist/changelog/feed.xml. */
export const feed = changelogFeed(copy)

/** The Studios changelog as an Atom feed; the prerender writes it to dist/studios/changelog/feed.xml. */
export const studiosFeed = studiosFeedOf(copy)

/** Console version → entry page, as middleware.ts redirects them; the prerender checks each one arrives. */
export const studiosConsoleRedirects = consoleRedirects(entriesOf(copy))

/** Where middleware.ts sends a path under /studios/changelog/console. */
export const studiosConsoleTarget = (pathname: string) => consoleRedirectTarget(pathname, entriesOf(copy))

export const paths = pages.map((p) => p.path)

/** path → the copy parts the route declares (`copy` in src/routes.ts). */
export const routeCopy: Record<string, CopyPart[]> = Object.fromEntries(
  [...routes, notFoundRoute].map((r) => [r.path, r.copy ?? []]),
)

const { core, parts } = splitCopy(resources.en.translation)

/**
 * Renders a page the way the browser first sees it: with the core copy and only the
 * given parts, not everything. The prerender compares this with render(path); any
 * difference is a string the browser would not have when it hydrates.
 */
export async function renderWithCopy(path: string, copyParts: CopyPart[]): Promise<string> {
  const scoped = i18n.createInstance()
  await scoped.init({
    resources: { en: { translation: core } },
    lng: 'en',
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
  })
  for (const part of copyParts) scoped.addResourceBundle('en', 'translation', parts[part], true, true)
  return renderToString(
    <I18nextProvider i18n={scoped}>
      <StaticRouter location={path}>
        <AppRoutes components={components} />
      </StaticRouter>
    </I18nextProvider>,
  )
}

/** Any path no route claims; rendering it yields the 404 page for `dist/404.html`. */
export const notFoundPath = '/404'
