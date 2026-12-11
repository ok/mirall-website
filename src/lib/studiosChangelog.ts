// The Mirall for Studios changelog, as data: one page per entry at /studios/changelog/<id>,
// a summary for each page's meta description, and the Atom feed the prerender writes beside them.
//
// The copy is in src/i18n/locales/studios-changelog.en.json, newest entry first. An entry is one
// change a studio can use, published when it works end to end: the Console part is live and the
// Mirall release it needs is out.

import { SITE_URL } from './schema'
import { formatDate } from './changelog'

/** The feature areas, in the order the Studios page lists them. Each has a page at /studios/<tag>. */
export const STUDIOS_TAGS = ['configuration', 'backup', 'activity-log', 'relay', 'audit-log', 'console'] as const
export type StudiosTag = (typeof STUDIOS_TAGS)[number]

export interface StudiosItem {
  where: 'console' | 'app'
  text: string
  tags: StudiosTag[]
  doc?: string
}

export interface StudiosEntry {
  id: string
  /** ISO date, YYYY-MM-DD. */
  date: string
  title: string
  /** The Console release, if the entry has a Console part. */
  console?: string
  /** The Mirall release, if the entry has an app part. */
  app?: string
  /** The Mirall version the computers need, as major.minor. */
  needs?: string
  items: StudiosItem[]
}

export const STUDIOS_CHANGELOG_PATH = '/studios/changelog'
export const STUDIOS_FEED_PATH = '/studios/changelog/feed.xml'
export const entryPath = (id: string) => `${STUDIOS_CHANGELOG_PATH}/${id}`

export function entriesOf(copy: Record<string, unknown>): StudiosEntry[] {
  return ((copy.studiosChangelog as { entries?: StudiosEntry[] } | undefined)?.entries ?? [])
}

/** Every entry page, for the prerender. */
export function entryPaths(copy: Record<string, unknown>): string[] {
  return entriesOf(copy).map((e) => entryPath(e.id))
}

/**
 * One address per Console release: /studios/changelog/console/<version>, with the version as
 * the entry's `console` field has it ("0.4.0", no "v"). The Console's help page links there
 * and cannot know which entry carries its release, so the address redirects to it
 * (middleware.ts). Not pages: they are in neither the sitemap nor the feed.
 */
export const STUDIOS_CONSOLE_PREFIX = `${STUDIOS_CHANGELOG_PATH}/console`

type ConsoleEntry = Pick<StudiosEntry, 'id' | 'console'>

/** Console version → its entry's page. Where two entries name one version, the newer has it. */
export function consoleRedirects(entries: ConsoleEntry[]): Record<string, string> {
  const out: Record<string, string> = {}
  for (const e of entries) if (e.console && !(e.console in out)) out[e.console] = entryPath(e.id)
  return out
}

/**
 * Where a path under STUDIOS_CONSOLE_PREFIX leads: the entry for that Console version, or the
 * changelog itself for a version with no entry (yet), so the link is never dead.
 */
export function consoleRedirectTarget(pathname: string, entries: ConsoleEntry[]): string {
  const rest = pathname.slice(STUDIOS_CONSOLE_PREFIX.length).replace(/^\/|\/$/g, '')
  let version = rest
  try {
    version = decodeURIComponent(rest)
  } catch {
    // A malformed escape is no version.
  }
  const redirects = consoleRedirects(entries)
  return Object.hasOwn(redirects, version) ? redirects[version] : STUDIOS_CHANGELOG_PATH
}

/** The entries with an item tagged `tag`, newest first. */
export const entriesFor = (entries: StudiosEntry[], tag?: string) =>
  tag ? entries.filter((e) => e.items.some((i) => i.tags.includes(tag as StudiosTag))) : entries

const plain = (s: string) => s.replace(/\*\*/g, '').replace(/`/g, '').replace(/\s+/g, ' ').trim()

/** An entry's meta description: its title, then the bold lead of each item, for as many as fit. */
export function entrySummary(entry: StudiosEntry, max = 160): string {
  let out = `${entry.title}.`
  for (const item of entry.items) {
    const lead = plain(item.text.match(/^\*\*([^*]+)\*\*/)?.[1] ?? item.text.split(/(?<=\.)\s/)[0])
    const sentence = /[.!?]$/.test(lead) ? lead : `${lead.replace(/[,;:]$/, '')}.`
    if (`${out} ${sentence}`.length > max) break
    out = `${out} ${sentence}`
  }
  return out
}

const xml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** The inline markup the copy uses (**bold**, `code`, [label](href)) as HTML, for the feed. */
function inlineHtml(text: string): string {
  return xml(text)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, href) => `<a href="${href.startsWith('http') ? href : SITE_URL + href}">${label}</a>`)
}

/** The entries as an Atom feed, newest first. */
export function studiosFeed(copy: Record<string, unknown>): string {
  const entries = entriesOf(copy)
  const body = entries.map((e) => {
    const url = `${SITE_URL}${entryPath(e.id)}`
    const groups = (['console', 'app'] as const)
      .map((where) => {
        const items = e.items.filter((i) => i.where === where)
        if (!items.length) return ''
        const heading = where === 'console' ? 'In the Console' : `In Mirall ${e.app}`
        return `<h3>${xml(heading)}</h3><ul>${items.map((i) => `<li>${inlineHtml(i.text)}</li>`).join('')}</ul>`
      })
      .join('')
    const needs = e.needs ? `<p>Needs Mirall ${xml(e.needs)} or later on each computer.</p>` : ''
    return `  <entry>
    <title>${xml(e.title)}</title>
    <id>${url}</id>
    <link rel="alternate" type="text/html" href="${url}"/>
    <published>${e.date}T00:00:00Z</published>
    <updated>${e.date}T00:00:00Z</updated>
    <summary>${xml(entrySummary(e, 300))}</summary>
    <content type="html">${xml(needs + groups)}</content>
  </entry>`
  })
  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>Mirall for Studios: what's new</title>
  <subtitle>Changes to the Mirall Console and to Mirall on the computers it manages.</subtitle>
  <id>${SITE_URL}${STUDIOS_CHANGELOG_PATH}</id>
  <link rel="self" type="application/atom+xml" href="${SITE_URL}${STUDIOS_FEED_PATH}"/>
  <link rel="alternate" type="text/html" href="${SITE_URL}${STUDIOS_CHANGELOG_PATH}"/>
  <updated>${entries[0]?.date ?? '1970-01-01'}T00:00:00Z</updated>
  <author><name>Mirall</name><uri>${SITE_URL}</uri></author>
  <icon>${SITE_URL}/favicon.svg</icon>
${body.join('\n')}
</feed>
`
}

export { formatDate }
