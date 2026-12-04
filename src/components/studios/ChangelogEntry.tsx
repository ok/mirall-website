import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { RichText } from '../docs/blocks'
import { entryPath, formatDate, type StudiosEntry, type StudiosTag } from '../../lib/studiosChangelog'

/**
 * One Studios changelog entry: the date and the versions it involves on the left, then what
 * changed in the Console and what changed in Mirall. On the index the title links to the
 * entry's own page; on that page it is the h1. `tag` narrows the items to one feature.
 */
export default function ChangelogEntry({ entry, page = false, tag }: { entry: StudiosEntry; page?: boolean; tag?: StudiosTag }) {
  const { t } = useTranslation()
  const Heading = page ? 'h1' : 'h2'
  const items = tag ? entry.items.filter((i) => i.tags.includes(tag)) : entry.items

  return (
    <article className="st-rel" id={page ? undefined : entry.id}>
      <div className="st-rel-when">
        <time dateTime={entry.date}>{formatDate(entry.date)}</time>
        {entry.console && <span>Console {entry.console}</span>}
        {entry.app && <span>Mirall {entry.app}</span>}
        {entry.needs && <span className="st-pill st-warn">{t('studiosChangelog.needs', { version: entry.needs })}</span>}
      </div>
      <div className="st-rel-body">
        <Heading className="st-rel-title">
          {page ? entry.title : <Link to={entryPath(entry.id)}>{entry.title}</Link>}
        </Heading>
        {(['console', 'app'] as const).map((where) => {
          const group = items.filter((i) => i.where === where)
          if (!group.length) return null
          return (
            <section key={where} className="st-rel-group">
              <h3 className="st-k">{where === 'console' ? t('studiosChangelog.inConsole') : t('studiosChangelog.inApp', { version: entry.app })}</h3>
              <ul>
                {group.map((item) => (
                  <li key={item.text}>
                    <RichText text={item.text} />
                    {item.doc && (
                      <>
                        {' '}
                        <Link className="st-rel-doc" to={item.doc}>{t('studiosChangelog.docs')} →</Link>
                      </>
                    )}
                    <span className="st-rel-tags">
                      {item.tags.map((tg) => <span key={tg}>{t(`studiosChangelog.tags.${tg}`)}</span>)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )
        })}
      </div>
    </article>
  )
}
