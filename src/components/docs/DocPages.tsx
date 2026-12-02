import { useEffect, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, CaretRight } from '@phosphor-icons/react'
import Seo from '../Seo'
import NotFound from '../../pages/NotFound'
import DocsLayout, { DocsHeader } from './DocsLayout'
import { Bullets, DocBlocks, DocImage, RefTable, RelatedLinks, RichText } from './blocks'
import { stepsFromDoc, stripInline } from './content'
import {
  DOC_SETS,
  MOVED,
  SECTION_NAMES,
  articlesOf,
  parseDocPath,
  summaryOf,
  type Article,
  type DocSectionKey,
  type DocSetKey,
} from './docSets'
import { STUDIOS_DOCS_NAV, studiosDocsHeader } from './studios'
import { breadcrumbSchema, howToSchema } from '../../lib/schema'

// One page per article, and a section page that lists them. Both doc sets (the app's and
// Mirall for Studios') render through these; the copy decides what is on them.

function useSection(set: DocSetKey, section: DocSectionKey) {
  const { t } = useTranslation()
  const { ns, base } = DOC_SETS[set]
  const articles = articlesOf(t(`${ns}.${section}`, { returnObjects: true }), section)
  const layout =
    set === 'studios'
      ? { nav: STUDIOS_DOCS_NAV, navLabelKey: 'studiosDocs.title', header: studiosDocsHeader(t) }
      : {}
  return { t, ns, base, articles, layout, sectionPath: `${base}/${section}` }
}

/**
 * A section's front page: its articles, by title and summary, grouped as the guides are.
 *
 * It also forwards the links from before articles had their own pages. Those put the
 * article in the fragment (`/docs/guides#create-a-space`), which never reaches the server,
 * so only the page itself can send the reader on. The desktop app has shipped links of that
 * form, so this stays for as long as old versions of it are in use.
 */
export function DocIndexPage({
  set,
  section,
  title,
  description,
}: {
  set: DocSetKey
  section: DocSectionKey
  title: string
  description: string
}) {
  const { t, ns, articles, layout, sectionPath } = useSection(set, section)
  const { hash } = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    const id = decodeURIComponent(hash.slice(1))
    if (!id) return
    const moved = MOVED[`${sectionPath}#${id}`]
    if (moved) navigate(moved, { replace: true })
    else if (articles.some((a) => a.id === id)) navigate(`${sectionPath}/${id}`, { replace: true })
  }, [hash, sectionPath, articles, navigate])

  const groups: Array<{ id?: string; title?: string; articles: Article[] }> = []
  for (const a of articles) {
    const last = groups[groups.length - 1]
    if (last && last.id === a.group?.id) last.articles.push(a)
    else groups.push({ id: a.group?.id, title: a.group?.title, articles: [a] })
  }

  const sidebar =
    section === 'guides'
      ? groups.map((g) => ({ id: g.id!, label: g.title! }))
      : articles.map((a) => ({ id: a.id, label: a.doc.title, to: `${sectionPath}/${a.id}` }))

  return (
    <DocsLayout
      active={section}
      sections={sidebar}
      {...layout}
      seo={
        <Seo
          title={title}
          description={description}
          path={sectionPath}
          jsonLd={breadcrumbSchema([...DOC_SETS[set].crumbs, { name: SECTION_NAMES[section], path: sectionPath }])}
        />
      }
    >
      <DocsHeader
        label={t(`${ns}.${section}.label`)}
        heading={t(`${ns}.${section}.heading`)}
        intro={t(`${ns}.${section}.intro`)}
      />

      {groups.map((group, gi) => (
        <section key={group.id ?? gi} id={group.id} className="scroll-mt-28 mb-12">
          {group.title && (
            <h2 className="text-sm font-bold uppercase tracking-[0.1em] text-on-surface-variant mb-4">
              {group.title}
            </h2>
          )}
          <ul className="space-y-1 -mx-5">
            {group.articles.map((a) => (
              <li key={a.id}>
                <Link
                  to={`${sectionPath}/${a.id}`}
                  className="group block rounded-xl px-5 py-4 hover:bg-surface-container-low transition-colors"
                >
                  <span className="flex items-center gap-2 text-lg font-bold font-headline text-on-surface group-hover:text-primary transition-colors">
                    {a.doc.title}
                    <ArrowRight
                      size={16}
                      weight="bold"
                      className="text-primary opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all"
                      aria-hidden="true"
                    />
                  </span>
                  <span className="block mt-1 text-on-surface-variant leading-relaxed">{summaryOf(a.doc, 200)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </DocsLayout>
  )
}

/** One article, on its own page: `<base>/<section>/<id>`. */
export function DocArticlePage({ set }: { set: DocSetKey }) {
  const { pathname } = useLocation()
  const parsed = parseDocPath(pathname)
  const section = parsed?.section ?? 'guides'
  const { t, ns, articles, layout, sectionPath } = useSection(set, section)

  const index = articles.findIndex((a) => a.id === parsed?.id)
  if (!parsed || index < 0) return <NotFound />

  const { doc, group } = articles[index]
  const prev = articles[index - 1]
  const next = articles[index + 1]
  const path = `${sectionPath}/${doc.id}`
  const sectionLabel = t(`${ns}.nav.${section}`)

  // Guides are many; the sidebar lists the article's own group. Other sections are short
  // enough to list whole.
  const siblings = group ? articles.filter((a) => a.group?.id === group.id) : articles
  const sidebar = siblings.map((a) => ({
    id: a.id,
    label: a.doc.title,
    to: `${sectionPath}/${a.id}`,
    current: a.id === doc.id,
  }))

  const steps = section === 'guides' || section === 'tutorials' ? stepsFromDoc(doc) : null
  const summary = summaryOf(doc)
  const jsonLd = [
    breadcrumbSchema([
      ...DOC_SETS[set].crumbs,
      { name: SECTION_NAMES[section], path: sectionPath },
      { name: stripInline(doc.title), path },
    ]),
    ...(steps ? [howToSchema(doc.title, summary, steps)] : []),
  ]

  return (
    <DocsLayout
      active={section}
      sections={sidebar}
      {...layout}
      seo={
        <Seo
          title={`${stripInline(doc.title)} — ${DOC_SETS[set].titleSuffix}`}
          description={summary}
          path={path}
          ogType="article"
          jsonLd={jsonLd}
        />
      }
    >
      <article>
        <DocsHeader
          label={
            <nav aria-label="Breadcrumb">
              <ol className="flex flex-wrap items-center gap-2">
                <li>
                  <Link to={sectionPath} className="hover:text-emerald-500 transition-colors">
                    {sectionLabel}
                  </Link>
                </li>
                {group && (
                  <>
                    <li aria-hidden="true">
                      <CaretRight size={11} weight="bold" />
                    </li>
                    <li>
                      <Link to={`${sectionPath}#${group.id}`} className="hover:text-emerald-500 transition-colors">
                        {group.title}
                      </Link>
                    </li>
                  </>
                )}
              </ol>
            </nav>
          }
          heading={doc.title}
          intro={doc.intro}
        />
        {doc.blocks && <DocBlocks blocks={doc.blocks} />}
        {doc.table && <RefTable columns={doc.table.columns} rows={doc.table.rows} />}
        {doc.list && <Bullets items={doc.list} />}
        {doc.image && (
          <DocImage src={doc.image.src} alt={doc.image.alt} width={doc.image.width} height={doc.image.height} />
        )}
        {doc.related && <RelatedLinks links={doc.related} />}
      </article>

      {(prev || next) && (
        <nav aria-label={sectionLabel} className="mt-16 grid sm:grid-cols-2 gap-4">
          {prev ? (
            <PagerLink to={`${sectionPath}/${prev.id}`} direction="prev" title={prev.doc.title} />
          ) : (
            <span />
          )}
          {next && <PagerLink to={`${sectionPath}/${next.id}`} direction="next" title={next.doc.title} />}
        </nav>
      )}
    </DocsLayout>
  )
}

function PagerLink({ to, direction, title }: { to: string; direction: 'prev' | 'next'; title: string }): ReactNode {
  const { t } = useTranslation()
  const isNext = direction === 'next'
  return (
    <Link
      to={to}
      rel={direction}
      className={`group block rounded-xl bg-surface-container-low px-5 py-4 hover:bg-surface-container transition-colors ${isNext ? 'sm:text-right sm:col-start-2' : ''}`}
    >
      <span className={`flex items-center gap-1.5 text-sm text-on-surface-variant ${isNext ? 'sm:justify-end' : ''}`}>
        {!isNext && <ArrowLeft size={14} weight="bold" aria-hidden="true" />}
        {t(isNext ? 'docs.pager.next' : 'docs.pager.previous')}
        {isNext && <ArrowRight size={14} weight="bold" aria-hidden="true" />}
      </span>
      <span className="block mt-1 font-bold font-headline text-on-surface group-hover:text-primary transition-colors">
        <RichText text={title} />
      </span>
    </Link>
  )
}
