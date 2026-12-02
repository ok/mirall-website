import type { DocItem } from './content'
import { stripInline } from './content'
import { STUDIOS_DOCS } from './studios'

// The two documentation sets, and how their copy becomes one page per article. Kept free of
// JSX: the prerender (src/entry-server.tsx) uses it too, to enumerate the article pages.
//
// Each article is an entry in the copy (en.json `docs`, studios-docs.en.json `studiosDocs`)
// and gets the URL <base>/<section>/<id>. Its id is therefore its address: renaming one breaks
// every link to it, including the desktop app's (playbook §2.5). Old links of the form
// <base>/<section>#<id> still work: the section page forwards them (DocIndexPage).

export type DocSetKey = 'app' | 'studios'
export type DocSectionKey = 'tutorials' | 'guides' | 'reference' | 'explanation'
export const DOC_SECTIONS: DocSectionKey[] = ['tutorials', 'guides', 'reference', 'explanation']

export interface DocSet {
  base: string
  /** Where the set's copy sits in the translation tree. */
  ns: 'docs' | 'studiosDocs'
  /** The breadcrumb trail above the section, as names and paths. */
  crumbs: Array<{ name: string; path: string }>
  /** Appended to every article's <title>. */
  titleSuffix: string
}

export const DOC_SETS: Record<DocSetKey, DocSet> = {
  app: {
    base: '/docs',
    ns: 'docs',
    crumbs: [
      { name: 'Home', path: '/' },
      { name: 'Documentation', path: '/docs' },
    ],
    titleSuffix: 'Mirall Docs',
  },
  studios: {
    base: STUDIOS_DOCS,
    ns: 'studiosDocs',
    crumbs: [
      { name: 'Home', path: '/' },
      { name: 'Mirall for Studios', path: '/studios' },
      { name: 'Documentation', path: STUDIOS_DOCS },
    ],
    titleSuffix: 'Mirall for Studios Docs',
  },
}

export const SECTION_NAMES: Record<DocSectionKey, string> = {
  tutorials: 'Tutorials',
  guides: 'How-to guides',
  reference: 'Reference',
  explanation: 'Explanation',
}

/**
 * Articles that were folded into another. The old id is now a subheading in the article it
 * moved to, so `#<old id>` links and the desktop app's deep links still land on it.
 * Keyed by "<base>/<section>#<old id>"; the value is the new path and anchor.
 */
export const MOVED: Record<string, string> = {
  '/docs/guides#change-language': '/docs/guides/appearance-and-language#change-language',
  '/docs/guides#theme-and-display-size': '/docs/guides/appearance-and-language#theme-and-display-size',
  '/docs/guides#unshare-a-file': '/docs/guides/share-files#unshare-a-file',
  '/docs/reference#verified-files': '/docs/reference/file-statuses#verified-files',
  [`${STUDIOS_DOCS}/reference#key-statuses`]: `${STUDIOS_DOCS}/reference/statuses#key-statuses`,
  [`${STUDIOS_DOCS}/reference#delivery-statuses`]: `${STUDIOS_DOCS}/reference/statuses#delivery-statuses`,
  [`${STUDIOS_DOCS}/reference#instance-statuses`]: `${STUDIOS_DOCS}/reference/statuses#instance-statuses`,
}

export interface Article {
  id: string
  doc: DocItem
  /** The guide group it sits in; only guides are grouped. */
  group?: { id: string; title: string }
}

interface Group {
  id: string
  title: string
  docs: DocItem[]
}

/** The articles of one section, in reading order, from that section's copy object. */
export function articlesOf(sectionCopy: unknown, section: DocSectionKey): Article[] {
  const copy = (sectionCopy ?? {}) as Record<string, unknown>
  if (section === 'guides') {
    return ((copy.groups as Group[] | undefined) ?? []).flatMap((g) =>
      g.docs.map((doc) => ({ id: doc.id, doc, group: { id: g.id, title: g.title } })),
    )
  }
  const field = section === 'tutorials' ? 'items' : section === 'reference' ? 'sections' : 'topics'
  return ((copy[field] as DocItem[] | undefined) ?? []).map((doc) => ({ id: doc.id, doc }))
}

/** Every article page's path, for the prerender. `copy` is the whole translation tree. */
export function articlePaths(copy: Record<string, unknown>, set: DocSetKey, section: DocSectionKey): string[] {
  const { base, ns } = DOC_SETS[set]
  const sectionCopy = (copy[ns] as Record<string, unknown> | undefined)?.[section]
  return articlesOf(sectionCopy, section).map((a) => `${base}/${section}/${a.id}`)
}

/** Which set, section and article a docs path names, or null. */
export function parseDocPath(pathname: string): { set: DocSetKey; section: DocSectionKey; id?: string } | null {
  for (const set of ['studios', 'app'] as const) {
    const { base } = DOC_SETS[set]
    if (!pathname.startsWith(`${base}/`)) continue
    const [section, id] = pathname.slice(base.length + 1).split('/')
    if ((DOC_SECTIONS as string[]).includes(section)) return { set, section: section as DocSectionKey, id: id || undefined }
  }
  return null
}

const plain = (text: string) => stripInline(text).replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\s+/g, ' ').trim()

/**
 * One or two sentences that say what an article is: its own `description`, else its intro,
 * else its opening paragraph or first step. Used for the meta description and the section
 * index, so it is cut at a sentence end where one falls within the limit.
 */
export function summaryOf(doc: DocItem, max = 160): string {
  // Written to length on purpose; used whole.
  if (doc.description) return plain(doc.description)
  const first = doc.blocks?.find((b) => b.type === 'p' || b.type === 'steps')
  const source =
    doc.intro ??
    (first?.type === 'p' ? first.text : first?.type === 'steps' ? first.items[0]?.text : undefined) ??
    doc.title
  const text = plain(source)
  if (text.length <= max) return text
  const cut = text.slice(0, max)
  const sentence = cut.lastIndexOf('. ')
  if (sentence > max * 0.5) return cut.slice(0, sentence + 1)
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:—–-]+$/, '')}…`
}
