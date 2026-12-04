import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import {
  STUDIOS_CHANGELOG_PATH,
  entriesFor,
  entryPath,
  formatDate,
  type StudiosEntry,
  type StudiosTag,
} from '../../lib/studiosChangelog'

/**
 * The newest Studios changelog entries as cards, for one feature or for all of them. A page
 * that shows it declares the `studiosChangelog` copy part in src/routes.ts.
 */
export default function StudiosNews({ tag, limit = 3 }: { tag?: StudiosTag; limit?: number }) {
  const { t } = useTranslation()
  const entries = entriesFor(t('studiosChangelog.entries', { returnObjects: true }) as unknown as StudiosEntry[], tag).slice(0, limit)
  if (!entries.length) return null

  return (
    <div className="st-news">
      <div className="st-news-head">
        <span className="st-eyebrow" data-reveal>{t('studiosChangelog.latest')}</span>
        <Link className="st-btn st-btn-ghost" to={`${STUDIOS_CHANGELOG_PATH}${tag ? `#${tag}` : ''}`} data-reveal>
          {t('studiosChangelog.allChanges')} →
        </Link>
      </div>
      <ul>
        {entries.map((e) => {
          const tags = [...new Set(e.items.flatMap((i) => i.tags))].filter((tg) => tg !== tag).slice(0, 3)
          return (
            <li key={e.id} data-reveal>
              <Link className="st-spot" to={entryPath(e.id)}>
                <time dateTime={e.date}>{formatDate(e.date)}</time>
                <b>{e.title}</b>
                {e.needs && <span className="st-pill st-warn">{t('studiosChangelog.needs', { version: e.needs })}</span>}
                {tags.length > 0 && (
                  <span className="st-rel-tags">{tags.map((tg) => <span key={tg}>{t(`studiosChangelog.tags.${tg}`)}</span>)}</span>
                )}
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
