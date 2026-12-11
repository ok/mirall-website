// Runs on Vercel, in front of the static site, for one prefix only (see `config`).
//
// /studios/changelog/console/<version> → the Studios changelog entry for that Console release.
// The Console's help page links there. The map is read from the changelog's own copy, so an
// entry that names a Console version has its address without anyone listing it; a version
// with no entry goes to the changelog. Temporary redirects, because a version may get its
// entry later. The build checks every one of them (scripts/prerender.mjs).
import changelog from './src/i18n/locales/studios-changelog.en.json'
import { consoleRedirectTarget } from './src/lib/studiosChangelog'

export const config = { matcher: ['/studios/changelog/console', '/studios/changelog/console/:path*'] }

export default function middleware(request: Request): Response {
  const url = new URL(request.url)
  const target = new URL(consoleRedirectTarget(url.pathname, changelog.entries), url)
  return new Response(null, { status: 302, headers: { Location: target.href } })
}
