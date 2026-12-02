import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router-dom'
import { ArrowLeft, ArrowRight } from '@phosphor-icons/react'
import Seo from '../components/Seo'
import DocsLayout, { DocsHeader } from '../components/docs/DocsLayout'
import ReleaseNotes from '../components/ReleaseNotes'
import NotFound from './NotFound'
import { breadcrumbSchema, releaseNotesSchema } from '../lib/schema'
import { CHANGELOG_PATH, formatDate, releasePath, releaseSummary, type Release } from '../lib/changelog'

/** One release, on its own page: /changelog/<slug>. Which one comes from the URL. */
export default function ChangelogRelease() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const releases = t('changelog.releases', { returnObjects: true }) as unknown as Release[]

  const index = releases.findIndex((r) => releasePath(r.version) === pathname.replace(/\/$/, ''))
  if (index < 0) return <NotFound />

  const release = releases[index]
  const newer = releases[index - 1]
  const older = releases[index + 1]
  const path = releasePath(release.version)
  const summary = releaseSummary(release)

  const sections = releases.map((r) => ({
    id: `v${r.version}`,
    label: `v${r.version}`,
    to: releasePath(r.version),
    current: r.version === release.version,
  }))

  return (
    <DocsLayout
      active="changelog"
      sections={sections}
      collapseAfter={5}
      seo={
        <Seo
          title={`Mirall ${release.version} release notes`}
          description={summary}
          path={path}
          ogType="article"
          jsonLd={[
            breadcrumbSchema([
              { name: 'Home', path: '/' },
              { name: 'Changelog', path: CHANGELOG_PATH },
              { name: `Mirall ${release.version}`, path },
            ]),
            releaseNotesSchema(release, summary, path),
          ]}
        />
      }
    >
      <article>
        <DocsHeader
          label={
            <nav aria-label="Breadcrumb">
              <Link to={CHANGELOG_PATH} className="hover:text-emerald-500 transition-colors">
                {t('changelog.label')}
              </Link>
            </nav>
          }
          heading={`Mirall ${release.version}`}
        />
        <p className="-mt-8 mb-12 text-on-surface-variant font-medium">
          <time dateTime={release.date}>{t('changelog.released', { date: formatDate(release.date) })}</time>
        </p>
        <ReleaseNotes sections={release.sections} />
      </article>

      {(newer || older) && (
        <nav aria-label={t('changelog.label')} className="mt-16 grid sm:grid-cols-2 gap-4">
          {older ? <Pager to={releasePath(older.version)} label={t('changelog.older')} version={older.version} rel="prev" /> : <span />}
          {newer && <Pager to={releasePath(newer.version)} label={t('changelog.newer')} version={newer.version} rel="next" />}
        </nav>
      )}
    </DocsLayout>
  )
}

function Pager({ to, label, version, rel }: { to: string; label: string; version: string; rel: 'prev' | 'next' }) {
  const isNext = rel === 'next'
  return (
    <Link
      to={to}
      rel={rel}
      className={`group block rounded-xl bg-surface-container-low px-5 py-4 hover:bg-surface-container transition-colors ${isNext ? 'sm:text-right sm:col-start-2' : ''}`}
    >
      <span className={`flex items-center gap-1.5 text-sm text-on-surface-variant ${isNext ? 'sm:justify-end' : ''}`}>
        {!isNext && <ArrowLeft size={14} weight="bold" aria-hidden="true" />}
        {label}
        {isNext && <ArrowRight size={14} weight="bold" aria-hidden="true" />}
      </span>
      <span className="block mt-1 font-bold font-headline text-on-surface group-hover:text-primary transition-colors">
        Mirall {version}
      </span>
    </Link>
  )
}
