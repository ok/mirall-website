import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import Seo from '../Seo'
import StudioLayout from './StudioLayout'
import Words from './Words'
import { breadcrumbSchema } from '../../lib/schema'
import { FEATURES, FEATURE_SHOTS, type FeatureSlug } from './featureShots'

interface Tile { title: string; text: string }
interface Shot { caption: string; alt?: string; none?: string }
interface Faq { q: string; a: string }
interface DocLink { kind: 'tutorial' | 'guide' | 'reference' | 'explanation'; title: string; to: string }
interface Feature {
  seo: { title: string; description: string }
  crumbHere: string
  tile: string
  title: string
  titleLine2: string
  lede: string
  aside?: { text: string; link: string; to: string }
  shots: [Shot, Shot]
  what: { title: string; titleLine2: string; items: Tile[] }
  how: { title: string; items: Tile[] }
  faq: Faq[]
  docs: DocLink[]
}

function TwoLine({ id, title, line2 }: { id: string; title: string; line2: string }) {
  return (
    <h2 id={id} data-split>
      <Words text={title} />
      <br />
      <span className="st-dim"><Words text={line2} start={title.split(/\s+/).length} /></span>
    </h2>
  )
}

/**
 * One page per Studios feature, all built the same way: what it is, both sides of it (the
 * Console and the computer it manages), what it does, how it works, questions, the docs for
 * it, and the next feature. `children` is a band of the page's own, after "How it works".
 */
export default function FeaturePage({ slug, children }: { slug: FeatureSlug; children?: ReactNode }) {
  const { t } = useTranslation()
  const f = t(`studios.featurePages.${slug}`, { returnObjects: true }) as unknown as Feature
  const c = (key: string) => t(`studios.featurePages.common.${key}`)
  const path = `/studios/${slug}`
  const [consoleShot, computerShot] = FEATURE_SHOTS[slug]
  const next = FEATURES[(FEATURES.indexOf(slug) + 1) % FEATURES.length]
  const nextFeature = t(`studios.featurePages.${next}`, { returnObjects: true }) as unknown as Feature
  const guide = f.docs.find((d) => d.kind === 'guide') ?? f.docs[0]

  return (
    <StudioLayout subpage>
      <Seo
        title={f.seo.title}
        description={f.seo.description}
        path={path}
        jsonLd={breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: c('crumb'), path: '/studios' },
          { name: f.crumbHere, path },
        ])}
      />

      <section className="st-hero st-sub" aria-labelledby={`${slug}-h`}>
        <div className="st-wrap">
          <nav className="st-crumb st-in" aria-label="Breadcrumb">
            <Link to="/studios">{c('crumb')}</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{f.crumbHere}</span>
          </nav>
          <h1 id={`${slug}-h`}>
            <Words text={f.title} />
            <br />
            <span className="st-l2"><Words text={f.titleLine2} start={f.title.split(/\s+/).length} /></span>
          </h1>
          <p className="st-lede st-in" style={{ '--i': 2 } as React.CSSProperties}>{f.lede}</p>
          {f.aside && (
            <p className="st-aside st-in" style={{ '--i': 2 } as React.CSSProperties}>
              {f.aside.text} <Link to={f.aside.to}>{f.aside.link} →</Link>
            </p>
          )}
          <div className="st-ctas st-in" style={{ '--i': 3 } as React.CSSProperties}>
            <Link className="st-btn st-btn-primary" to="/studios#beta">{c('cta')}</Link>
            <Link className="st-btn st-btn-ghost" to={guide.to}>{c('docsCta')}</Link>
          </div>
          <div className="st-pair st-in" style={{ '--i': 4 } as React.CSSProperties}>
            <figure>
              <div className="st-shot">
                <img
                  src={consoleShot.src}
                  srcSet={consoleShot.srcSet}
                  sizes="(min-width: 1200px) 566px, (min-width: 761px) 46vw, calc(100vw - 32px)"
                  width={1344}
                  height={1165}
                  alt={f.shots[0].alt ?? ''}
                  decoding="async"
                />
              </div>
              <figcaption><b>{c('consoleSide')}</b> {f.shots[0].caption}</figcaption>
            </figure>
            <figure>
              {computerShot ? (
                <div className="st-shot">
                  <img
                    src={computerShot.src}
                    srcSet={computerShot.srcSet}
                    sizes="(min-width: 1200px) 566px, (min-width: 761px) 46vw, calc(100vw - 32px)"
                    width={1344}
                    height={1165}
                    alt={f.shots[1].alt ?? ''}
                    loading="lazy"
                    decoding="async"
                  />
                </div>
              ) : (
                <div className="st-shot st-none"><p>{f.shots[1].none}</p></div>
              )}
              <figcaption><b>{c('computerSide')}</b> {f.shots[1].caption}</figcaption>
            </figure>
          </div>
        </div>
      </section>

      <section className="st-band st-alt" aria-labelledby={`${slug}-what-h`}>
        <div className="st-wrap">
          <div className="st-head">
            <span className="st-eyebrow" data-reveal>{c('what')}</span>
            <TwoLine id={`${slug}-what-h`} title={f.what.title} line2={f.what.titleLine2} />
          </div>
          <div className="st-tiles">
            {f.what.items.map((tile) => (
              <div className="st-spot" key={tile.title} data-reveal>
                <h3>{tile.title}</h3>
                <p>{tile.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="st-band" aria-labelledby={`${slug}-how-h`}>
        <div className="st-wrap">
          <div className="st-head">
            <span className="st-eyebrow" data-reveal>{c('how')}</span>
            <h2 id={`${slug}-how-h`} data-split><Words text={f.how.title} /></h2>
          </div>
          <div className="st-blocks">
            {f.how.items.map((item) => (
              <div className="st-spot" key={item.title} data-reveal>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {children}

      {/* Bands alternate in tone; a page's own band (children) takes the alternate tone after "How it works". */}
      <section className={`st-band${children ? '' : ' st-alt'}`} aria-labelledby={`${slug}-faq-h`}>
        <div className="st-wrap st-qa">
          <div>
            <span className="st-eyebrow" data-reveal>{c('faq')}</span>
            <h2 id={`${slug}-faq-h`} className="st-qa-h" data-split><Words text={c('faqTitle')} /></h2>
          </div>
          <div className="st-faq" data-reveal>
            {f.faq.map((item, i) => (
              <details key={item.q} open={i === 0}>
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </div>
        <div className="st-wrap">
          <span className="st-eyebrow st-docs-k" data-reveal>{c('docs')}</span>
          <ul className="st-docs">
            {f.docs.map((d) => (
              <li key={d.to} data-reveal>
                <Link className="st-spot" to={d.to}>
                  <span>{c(`kinds.${d.kind}`)}</span>
                  <b>{d.title}</b>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Latest changes: this feature's entries from the Studios changelog (/studios/changelog)
          go here, between the docs and the next feature. */}

      <section className={`st-band st-next-band${children ? ' st-alt' : ''}`} aria-label={c('next')}>
        <div className="st-wrap st-next">
          <Link to={`/studios/${next}`} data-reveal>
            <span className="st-eyebrow">{c('next')} · {nextFeature.crumbHere}</span>
            <b>{nextFeature.tile} →</b>
          </Link>
          <Link className="st-btn st-btn-primary" to="/studios#beta" data-reveal>{c('cta')}</Link>
        </div>
      </section>
    </StudioLayout>
  )
}
