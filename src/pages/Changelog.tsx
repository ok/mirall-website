import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { RssSimple } from '@phosphor-icons/react'
import Seo from '../components/Seo'
import DocsLayout, { DocsHeader } from '../components/docs/DocsLayout'
import ReleaseNotes from '../components/ReleaseNotes'
import { RichText } from '../components/docs/blocks'
import { breadcrumbSchema } from '../lib/schema'
import { FEED_PATH, formatDate, releasePath, type Release } from '../lib/changelog'

/**
 * Every release, newest first, in full. Each also has its own page (ChangelogRelease); the
 * `#v<version>` anchors here stay, as links to them predate those pages.
 */
export default function Changelog() {
  const { t } = useTranslation()
  const releases = t('changelog.releases', { returnObjects: true }) as unknown as Release[]

  const sections = releases.map((r) => ({ id: `v${r.version}`, label: `v${r.version}`, to: releasePath(r.version) }))

  return (
    <DocsLayout
      active="changelog"
      sections={sections}
      collapseAfter={5}
      seo={
        <Seo
          title="Mirall Changelog — What's New"
          description="Release notes for every Mirall version: new features, changes and fixes to the peer-to-peer large file transfer app for macOS, Windows and Linux."
          path="/changelog"
          jsonLd={breadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Changelog', path: '/changelog' },
          ])}
        />
      }
    >
      <DocsHeader
        label={t('changelog.label')}
        heading={t('changelog.heading')}
        intro={t('changelog.intro')}
      />
      {/* A file, not a route: a plain link, not a client-side one. */}
      <a
        href={FEED_PATH}
        className="-mt-6 mb-12 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-emerald-500 transition-colors"
      >
        <RssSimple size={16} weight="bold" aria-hidden="true" />
        {t('changelog.feed')}
      </a>
      <p className="-mt-6 mb-12 text-sm text-on-surface-variant">
        <RichText text={t('changelog.studios')} />
      </p>

      <div className="space-y-14">
        {releases.map((release) => (
          <section key={release.version} id={`v${release.version}`} className="scroll-mt-28">
            <div className="flex items-baseline gap-3 mb-6">
              <h2 className="text-2xl font-black font-headline text-on-surface">
                <Link to={releasePath(release.version)} className="hover:text-primary transition-colors">
                  v{release.version}
                </Link>
              </h2>
              <time className="text-sm text-on-surface-variant font-medium" dateTime={release.date}>
                {formatDate(release.date)}
              </time>
            </div>
            <ReleaseNotes sections={release.sections} />
          </section>
        ))}
      </div>
    </DocsLayout>
  )
}
