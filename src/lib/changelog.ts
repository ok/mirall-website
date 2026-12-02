// The changelog's releases, as data: one page per release at /changelog/<slug>, a summary
// for each page's meta description, and the Atom feed the prerender writes beside them.
//
// The copy is in en.json under `changelog.releases`, newest first.

import { SITE_URL } from './schema'

export interface Release {
  version: string
  /** ISO date, YYYY-MM-DD. */
  date: string
  sections: Array<{ heading: string; items: string[] }>
}

export const CHANGELOG_PATH = '/changelog'
export const FEED_PATH = '/changelog/feed.xml'

/**
 * The URL segment for a version: 1.14.0 → 1-14-0. Not the version as written, because a
 * last segment with dots reads as a file name to a static host, which may then skip the
 * directory's index.html and answer 404.
 */
export const releaseSlug = (version: string) => version.replace(/\./g, '-')
export const releasePath = (version: string) => `${CHANGELOG_PATH}/${releaseSlug(version)}`

export function releasesOf(copy: Record<string, unknown>): Release[] {
  return ((copy.changelog as { releases?: Release[] } | undefined)?.releases ?? [])
}

/** Every release page, for the prerender. */
export function releasePaths(copy: Record<string, unknown>): string[] {
  return releasesOf(copy).map((r) => releasePath(r.version))
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

/** 2026-11-24 → 24 November 2026. By hand, so the server and the browser cannot disagree. */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  return `${d} ${MONTHS[m - 1]} ${y}`
}

const plain = (s: string) => s.replace(/\*\*/g, '').replace(/`/g, '').replace(/\s+/g, ' ').trim()

/**
 * A release's meta description: the bold lead of each item, which is written as the
 * change in one sentence, for as many as fit.
 */
export function releaseSummary(release: Release, max = 160): string {
  const leads = release.sections.flatMap((s) =>
    s.items.map((item) => {
      const lead = plain(item.match(/^\*\*([^*]+)\*\*/)?.[1] ?? item.split(/(?<=\.)\s/)[0])
      // Some leads are a label ("**German interface**, …") rather than a sentence.
      return /[.!?]$/.test(lead) ? lead : `${lead.replace(/[,;:]$/, '')}.`
    }),
  )
  let out = `Mirall ${release.version}:`
  for (const lead of leads) {
    if (`${out} ${lead}`.length > max) break
    out = `${out} ${lead}`
  }
  if (out === `Mirall ${release.version}:`) out = `${out} ${leads[0]?.slice(0, max - out.length - 2)}…`
  return out
}

const xml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** The inline markup the copy uses (**bold**, `code`) as HTML, for the feed. */
function inlineHtml(text: string): string {
  return xml(text)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
}

/** The releases as an Atom feed, newest first. */
export function changelogFeed(copy: Record<string, unknown>): string {
  const releases = releasesOf(copy)
  const entries = releases.map((r) => {
    const url = `${SITE_URL}${releasePath(r.version)}`
    const html = r.sections
      .map((s) => `<h3>${xml(s.heading)}</h3><ul>${s.items.map((i) => `<li>${inlineHtml(i)}</li>`).join('')}</ul>`)
      .join('')
    return `  <entry>
    <title>Mirall ${xml(r.version)}</title>
    <id>${url}</id>
    <link rel="alternate" type="text/html" href="${url}"/>
    <published>${r.date}T00:00:00Z</published>
    <updated>${r.date}T00:00:00Z</updated>
    <summary>${xml(releaseSummary(r, 300))}</summary>
    <content type="html">${xml(html)}</content>
  </entry>`
  })
  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>Mirall releases</title>
  <subtitle>Release notes for Mirall, the peer-to-peer file transfer app.</subtitle>
  <id>${SITE_URL}${CHANGELOG_PATH}</id>
  <link rel="self" type="application/atom+xml" href="${SITE_URL}${FEED_PATH}"/>
  <link rel="alternate" type="text/html" href="${SITE_URL}${CHANGELOG_PATH}"/>
  <updated>${releases[0]?.date ?? '1970-01-01'}T00:00:00Z</updated>
  <author><name>Mirall</name><uri>${SITE_URL}</uri></author>
  <icon>${SITE_URL}/favicon.svg</icon>
${entries.join('\n')}
</feed>
`
}
