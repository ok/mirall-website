import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router-dom'
import Seo from '../components/Seo'
import StudioLayout from '../components/studios/StudioLayout'
import ChangelogEntry from '../components/studios/ChangelogEntry'
import NotFound from './NotFound'
import { breadcrumbSchema } from '../lib/schema'
import { STUDIOS_CHANGELOG_PATH, entryPath, entrySummary, type StudiosEntry } from '../lib/studiosChangelog'

/** One Studios changelog entry on its own page: /studios/changelog/<id>. Which one comes from the URL. */
export default function StudiosChangelogEntry() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const entries = t('studiosChangelog.entries', { returnObjects: true }) as unknown as StudiosEntry[]

  const index = entries.findIndex((e) => entryPath(e.id) === pathname.replace(/\/$/, ''))
  if (index < 0) return <NotFound />

  const entry = entries[index]
  const newer = entries[index - 1]
  const older = entries[index + 1]
  const path = entryPath(entry.id)

  return (
    <StudioLayout subpage>
      <Seo
        title={`${entry.title} — Mirall for Studios`}
        description={entrySummary(entry)}
        path={path}
        ogType="article"
        jsonLd={breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: t('studiosChangelog.crumb'), path: '/studios' },
          { name: t('studiosChangelog.label'), path: STUDIOS_CHANGELOG_PATH },
          { name: entry.title, path },
        ])}
      />

      <section className="st-band st-cl st-cl-page">
        <div className="st-wrap">
          <nav className="st-crumb" aria-label="Breadcrumb">
            <Link to="/studios">{t('studiosChangelog.crumb')}</Link>
            <span aria-hidden="true">/</span>
            <Link to={STUDIOS_CHANGELOG_PATH}>{t('studiosChangelog.label')}</Link>
          </nav>
          <ChangelogEntry entry={entry} page />
          {(newer || older) && (
            <nav className="st-pager" aria-label={t('studiosChangelog.label')}>
              {older ? (
                <Link to={entryPath(older.id)} rel="prev"><span>← {t('studiosChangelog.older')}</span>{older.title}</Link>
              ) : <span />}
              {newer && (
                <Link to={entryPath(newer.id)} rel="next" className="st-next"><span>{t('studiosChangelog.newer')} →</span>{newer.title}</Link>
              )}
            </nav>
          )}
        </div>
      </section>
    </StudioLayout>
  )
}
