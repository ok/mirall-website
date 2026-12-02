import { useEffect, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router-dom'
import Navbar, { type NavItem } from '../Navbar'
import Footer from '../Footer'
import { RichText } from './blocks'

export type DocsSection = 'overview' | 'tutorials' | 'guides' | 'reference' | 'explanation' | 'changelog'

export interface NavEntry {
  key: DocsSection
  to: string
  labelKey: string
}

const NAV: NavEntry[] = [
  { key: 'overview', to: '/docs', labelKey: 'docs.nav.overview' },
  { key: 'tutorials', to: '/docs/tutorials', labelKey: 'docs.nav.tutorials' },
  { key: 'guides', to: '/docs/guides', labelKey: 'docs.nav.guides' },
  { key: 'reference', to: '/docs/reference', labelKey: 'docs.nav.reference' },
  { key: 'explanation', to: '/docs/explanation', labelKey: 'docs.nav.explanation' },
  { key: 'changelog', to: '/changelog', labelKey: 'docs.nav.changelog' },
]

interface DocsLayoutProps {
  active: DocsSection
  /**
   * Sub-links under the active page: in-page anchors (`#id`), or, with `to`, other pages
   * such as the articles of a section. `current` marks the page being read.
   */
  sections?: Array<{ id: string; label: string; to?: string; current?: boolean }>
  /**
   * Show only the first this-many sub-links, with a button for the rest; for a long list
   * such as the changelog's releases. Open from the start when the current one is past them.
   */
  collapseAfter?: number
  seo: React.ReactNode
  children: React.ReactNode
  /**
   * Another documentation set's sidebar, its accessible name, and the links its header shows in
   * place of the site's. The app docs use the defaults; the Mirall for Studios docs pass their own.
   */
  nav?: NavEntry[]
  navLabelKey?: string
  header?: { items: NavItem[]; cta?: { label: string; shortLabel?: string; to: string } }
}

export default function DocsLayout({
  active,
  sections = [],
  collapseAfter,
  seo,
  children,
  nav = NAV,
  navLabelKey = 'docs.title',
  header,
}: DocsLayoutProps) {
  const { t } = useTranslation()
  const { hash } = useLocation()
  const [expanded, setExpanded] = useState(false)
  const listId = useId()
  const currentIndex = sections.findIndex((s) => s.current)
  const collapsible = collapseAfter !== undefined && sections.length > collapseAfter
  // The page being read is never hidden: past the cut, the list stays open, with no button.
  const pinnedOpen = collapsible && currentIndex >= collapseAfter
  const open = !collapsible || pinnedOpen || expanded
  const shown = open ? sections : sections.slice(0, collapseAfter)

  // react-router does not scroll to #hash targets on navigation; do it here so
  // cross-page "Related" and "Popular" deep links land on the right section.
  useEffect(() => {
    if (!hash) return
    const el = document.getElementById(decodeURIComponent(hash.slice(1)))
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [hash])

  return (
    <>
      {seo}
      <Navbar items={header?.items} cta={header?.cta} />
      <main className="pt-20">
        <div className="max-w-6xl mx-auto px-8 py-16">
          <div className="lg:grid lg:grid-cols-[14rem_1fr] lg:gap-12">
            <aside className="hidden lg:block">
              <nav
                aria-label={t(navLabelKey)}
                className="sticky top-28 text-sm"
              >
                <ul className="space-y-1">
                  {nav.map((entry) => {
                    const isActive = entry.key === active
                    return (
                      <li key={entry.key}>
                        <Link
                          to={entry.to}
                          aria-current={isActive ? 'page' : undefined}
                          className={
                            isActive
                              ? 'block rounded-lg px-3 py-2 font-bold text-primary bg-surface-container-low'
                              : 'block rounded-lg px-3 py-2 font-medium text-on-surface-variant hover:text-primary hover:bg-surface-container-low/60 transition-colors'
                          }
                        >
                          {t(entry.labelKey)}
                        </Link>
                        {isActive && sections.length > 0 && (
                          <>
                            <ul id={listId} className="mt-1 mb-2 ml-3 border-l border-outline-variant/30 space-y-0.5">
                              {shown.map((s) => (
                                <li key={s.id}>
                                  {s.to ? (
                                    <Link
                                      to={s.to}
                                      aria-current={s.current ? 'page' : undefined}
                                      className={
                                        s.current
                                          ? 'block py-1.5 pl-4 -ml-px border-l border-primary text-primary font-semibold'
                                          : 'block py-1.5 pl-4 -ml-px border-l border-transparent text-on-surface-variant hover:text-primary hover:border-primary transition-colors'
                                      }
                                    >
                                      {s.label}
                                    </Link>
                                  ) : (
                                    <a
                                      href={`#${s.id}`}
                                      className="block py-1.5 pl-4 -ml-px border-l border-transparent text-on-surface-variant hover:text-primary hover:border-primary transition-colors"
                                    >
                                      {s.label}
                                    </a>
                                  )}
                                </li>
                              ))}
                            </ul>
                            {collapsible && !pinnedOpen && (
                              <button
                                type="button"
                                aria-expanded={open}
                                aria-controls={listId}
                                onClick={() => setExpanded(!open)}
                                className="mb-2 ml-3 pl-4 py-1.5 text-sm font-semibold text-primary hover:text-emerald-500 transition-colors"
                              >
                                {open ? t('docs.sidebar.showFewer') : t('docs.sidebar.showAll', { count: sections.length })}
                              </button>
                            )}
                          </>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </nav>
            </aside>

            <div className="min-w-0">{children}</div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  )
}

/** Shared page header used across docs category pages. */
export function DocsHeader({
  label,
  heading,
  intro,
}: {
  /** Text, or a breadcrumb trail on an article page. */
  label: React.ReactNode
  heading: string
  intro?: string
}) {
  return (
    <header className="mb-12">
      <div className="uppercase tracking-[0.1em] text-primary font-bold mb-4 block text-sm">
        {label}
      </div>
      <h1 className="text-4xl md:text-5xl font-black font-headline text-on-surface tracking-tighter mb-5">
        {heading}
      </h1>
      {intro && (
        <p className="text-xl text-on-surface-variant leading-relaxed max-w-2xl"><RichText text={intro} /></p>
      )}
    </header>
  )
}
