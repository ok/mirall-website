import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { RssSimple } from '@phosphor-icons/react'
import Seo from '../components/Seo'
import StudioLayout from '../components/studios/StudioLayout'
import Words from '../components/studios/Words'
import ChangelogEntry from '../components/studios/ChangelogEntry'
import { RichText } from '../components/docs/blocks'
import { breadcrumbSchema } from '../lib/schema'
import {
  STUDIOS_CHANGELOG_PATH,
  STUDIOS_FEED_PATH,
  STUDIOS_TAGS,
  entriesFor,
  type StudiosEntry,
  type StudiosTag,
} from '../lib/studiosChangelog'

const isTag = (value: string): value is StudiosTag => (STUDIOS_TAGS as readonly string[]).includes(value)

/**
 * Every Studios changelog entry, newest first, with a filter per feature. The page is
 * prerendered with all of them; `#backup` and the like open it filtered, so a feature page
 * can link to its own changes.
 */
export default function StudiosChangelog() {
  const { t } = useTranslation()
  const entries = t('studiosChangelog.entries', { returnObjects: true }) as unknown as StudiosEntry[]
  const title = t('studiosChangelog.heading')
  const [tag, setTag] = useState<StudiosTag | undefined>()

  useEffect(() => {
    const read = () => {
      const hash = window.location.hash.slice(1)
      setTag(isTag(hash) ? hash : undefined)
    }
    read()
    window.addEventListener('hashchange', read)
    return () => window.removeEventListener('hashchange', read)
  }, [])

  const choose = (next?: StudiosTag) => {
    setTag(next)
    history.replaceState(null, '', next ? `#${next}` : STUDIOS_CHANGELOG_PATH)
  }

  return (
    <StudioLayout subpage>
      <Seo
        title={t('studiosChangelog.seo.title')}
        description={t('studiosChangelog.seo.description')}
        path={STUDIOS_CHANGELOG_PATH}
        jsonLd={breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: t('studiosChangelog.crumb'), path: '/studios' },
          { name: t('studiosChangelog.label'), path: STUDIOS_CHANGELOG_PATH },
        ])}
      />

      <section className="st-hero st-sub" aria-labelledby="cl-h">
        <div className="st-wrap">
          <nav className="st-crumb st-in" aria-label="Breadcrumb">
            <Link to="/studios">{t('studiosChangelog.crumb')}</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{t('studiosChangelog.label')}</span>
          </nav>
          <h1 id="cl-h">
            <Words text={title} />
            <br />
            <span className="st-l2"><Words text={t('studiosChangelog.headingLine2')} start={title.split(/\s+/).length} /></span>
          </h1>
          <p className="st-lede st-in" style={{ '--i': 2 } as React.CSSProperties}>{t('studiosChangelog.intro')}</p>
          {/* A file, not a route: a plain link, not a client-side one. */}
          <a className="st-feed st-in" style={{ '--i': 3 } as React.CSSProperties} href={STUDIOS_FEED_PATH}>
            <RssSimple size={16} weight="bold" aria-hidden="true" />
            {t('studiosChangelog.feed')}
          </a>
        </div>
      </section>

      <section className="st-band st-cl" aria-label={t('studiosChangelog.label')}>
        <div className="st-wrap">
          <div className="st-chips" role="group" aria-label={t('studiosChangelog.filterLabel')}>
            <button type="button" aria-pressed={!tag} onClick={() => choose()}>{t('studiosChangelog.all')}</button>
            {STUDIOS_TAGS.map((tg) => (
              <button type="button" id={tg} key={tg} aria-pressed={tag === tg} onClick={() => choose(tg)}>
                {t(`studiosChangelog.tags.${tg}`)}
              </button>
            ))}
          </div>
          {entriesFor(entries, tag).map((entry) => <ChangelogEntry key={entry.id} entry={entry} tag={tag} />)}
          <p className="st-for-it"><RichText text={t('studiosChangelog.appChangelog')} /></p>
        </div>
      </section>
    </StudioLayout>
  )
}
