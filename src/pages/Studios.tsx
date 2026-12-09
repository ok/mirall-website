import type { ReactNode } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import Seo from '../components/Seo'
import StudioLayout from '../components/studios/StudioLayout'
import Words from '../components/studios/Words'
import InfraDiagram from '../components/studios/InfraDiagram'
import BetaForm from '../components/studios/BetaForm'
import FreeApp from '../components/studios/FreeApp'
import StudiosNews from '../components/studios/StudiosNews'
import {
  ActivityPanel, AuditPanel, BackupPanel, InstancesPanel, ProfilePanel, RelayPanel,
} from '../components/studios/ConsolePanels'
import { HERO } from '../components/studios/shots'
import { breadcrumbSchema } from '../lib/schema'
import { CONSOLE_SIGN_IN_URL } from '../lib/links'

interface Feature { label: string; title: string; text: string }

const list = (value: unknown) => value as string[]

function Head({ eyebrow, title, line2, lede, id, statement = false }: {
  eyebrow: string; title: string; line2: string; lede?: string; id: string; statement?: boolean
}) {
  const first = title.split(/\s+/).length
  return (
    <div className="st-head">
      <span className="st-eyebrow" data-reveal>{eyebrow}</span>
      <h2 id={id} className={statement ? 'st-statement' : undefined} data-split>
        <Words text={title} />
        <br />
        {statement ? <em><Words text={line2} start={first} /></em> : <span className="st-dim"><Words text={line2} start={first} /></span>}
      </h2>
      {lede && <p className="st-lede" data-reveal>{lede}</p>}
    </div>
  )
}

/**
 * The six features, in the order the page shows them. Each tile leads to the feature's
 * own page; `size` is how much of the three-column grid it takes.
 */
const FEATURES: Array<{ key: string; to: string; panel: ReactNode; size?: 'wide' | 'whole' }> = [
  { key: 'configuration', to: '/studios/configuration', panel: <ProfilePanel />, size: 'wide' },
  { key: 'backup', to: '/studios/backup', panel: <BackupPanel /> },
  { key: 'activityLog', to: '/studios/activity-log', panel: <ActivityPanel /> },
  { key: 'relay', to: '/studios/relay', panel: <RelayPanel /> },
  { key: 'auditLog', to: '/studios/audit-log', panel: <AuditPanel /> },
  { key: 'console', to: '/studios/console', panel: <InstancesPanel />, size: 'whole' },
]

export default function Studios() {
  const { t } = useTranslation()
  const feature = (key: string) => t(`studios.features.${key}`, { returnObjects: true }) as Feature
  const heroTitle = t('studios.hero.title')

  return (
    <StudioLayout>
      <Seo
        title={t('studios.seo.title')}
        description={t('studios.seo.description')}
        path="/studios"
        jsonLd={breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: t('studios.hero.eyebrow'), path: '/studios' },
        ])}
      />

      <section className="st-hero" aria-labelledby="studios-h">
        <div className="st-wrap">
          <span className="st-eyebrow st-in">
            {t('studios.hero.eyebrow')} <span className="st-sep">/</span> {t('studios.hero.beta')}
          </span>
          <h1 id="studios-h">
            <Words text={heroTitle} />
            <br />
            <span className="st-l2"><Words text={t('studios.hero.titleLine2')} start={heroTitle.split(/\s+/).length} /></span>
          </h1>
          <p className="st-lede st-in" style={{ '--i': 2 } as React.CSSProperties}>{t('studios.hero.lede')}</p>
          <div className="st-ctas st-in" style={{ '--i': 3 } as React.CSSProperties}>
            <a className="st-btn st-btn-primary" href="#beta">{t('studios.hero.cta')}</a>
            <a className="st-btn st-btn-ghost" href="#features">{t('studios.hero.secondary')}</a>
          </div>
          <p className="st-signin st-in" style={{ '--i': 4 } as React.CSSProperties}>
            {t('studios.hero.signIn.text')} <a href={CONSOLE_SIGN_IN_URL}>{t('studios.hero.signIn.link')}</a>
          </p>
          <div className="st-free-slot st-in" style={{ '--i': 5 } as React.CSSProperties}>
            <FreeApp />
          </div>
          <ul className="st-facts st-in" style={{ '--i': 6 } as React.CSSProperties}>
            {list(t('studios.hero.facts', { returnObjects: true })).map((f) => <li key={f}>{f}</li>)}
          </ul>
          <div className="st-hero-shot st-in" style={{ '--i': 7 } as React.CSSProperties}>
            <picture>
              <source media="(max-width: 1024px)" srcSet={HERO.small} sizes="calc(100vw - 32px)" width={1080} height={675} />
              <img
                src={HERO.desktopSrc}
                srcSet={HERO.desktop}
                sizes="(min-width: 1200px) 1152px, calc(100vw - 48px)"
                width={2560}
                height={1600}
                alt={t('studios.hero.imageAlt')}
                fetchPriority="high"
                decoding="async"
              />
            </picture>
          </div>
        </div>
      </section>

      <section className="st-replaces" aria-label={t('studios.replaces.label')}>
        <div className="st-wrap">
          <p data-reveal>{t('studios.replaces.line')}</p>
          <ul>
            {list(t('studios.replaces.items', { returnObjects: true })).map((item) => <li key={item} data-reveal>{item}</li>)}
          </ul>
        </div>
      </section>

      <section className="st-band" id="features" aria-labelledby="features-h">
        <div className="st-wrap">
          <Head id="features-h" eyebrow={t('studios.features.eyebrow')} title={t('studios.features.title')} line2={t('studios.features.titleLine2')} lede={t('studios.features.lede')} />
          <div className="st-fgrid">
            {FEATURES.map(({ key, to, panel, size }) => {
              const f = feature(key)
              const span = size === 'wide' ? ' st-wide' : size === 'whole' ? ' st-whole' : ''
              return (
                <Link className={`st-card${span}`} to={to} key={key} data-reveal>
                  <div className="st-fcopy">
                    <span className="st-k">{f.label}</span>
                    <h3>{f.title}</h3>
                    <p>{f.text}</p>
                  </div>
                  {panel}
                  <span className="st-more">{t('studios.features.more')}<span className="sr-only">: {f.label}</span></span>
                </Link>
              )
            })}
          </div>
        </div>
      </section>

      <section className="st-band st-alt" id="infrastructure" aria-labelledby="infra-h">
        <div className="st-wrap">
          <Head id="infra-h" statement eyebrow={t('studios.infra.eyebrow')} title={t('studios.infra.title')} line2={t('studios.infra.titleLine2')} lede={t('studios.infra.lede')} />
          <InfraDiagram label={t('studios.infra.diagramLabel')} />
          <div className="st-sees st-infra-statement">
            <div data-reveal>
              <span className="st-k">{t('studios.infra.seesTitle')}</span>
              <ul>{list(t('studios.infra.sees', { returnObjects: true })).map((s) => <li key={s}>{s}</li>)}</ul>
            </div>
            <div data-reveal>
              <span className="st-k">{t('studios.infra.neverTitle')}</span>
              <ul className="st-never">{list(t('studios.infra.never', { returnObjects: true })).map((s) => <li key={s}>{s}</li>)}</ul>
            </div>
          </div>
          <ul className="st-assure" data-reveal>
            {list(t('studios.infra.assure', { returnObjects: true })).map((s) => <li key={s}>{s}</li>)}
          </ul>
          <p className="st-app-line" data-reveal>
            <Trans
              i18nKey="studios.infra.app"
              components={{
                space: <Link to="/docs/guides/create-a-space" />,
                invite: <Link to="/docs/guides/invite-people" />,
                mirror: <Link to="/docs/guides/mirror-a-folder-to-disk" />,
              }}
            />
          </p>
        </div>
      </section>

      <section className="st-band" id="whats-new" aria-label={t('studios.nav.whatsNew')}>
        <div className="st-wrap">
          <StudiosNews />
        </div>
      </section>

      <section className="st-band st-alt" id="beta" aria-labelledby="beta-h">
        <div className="st-wrap st-beta">
          <div className="st-beta-copy">
            <span className="st-eyebrow" data-reveal>{t('studios.beta.eyebrow')}</span>
            <h2 id="beta-h" data-split><Words text={t('studios.beta.title')} /></h2>
            <p className="st-lede" data-reveal>{t('studios.beta.lede')}</p>
            <ul className="st-ticks" data-reveal>
              {list(t('studios.beta.benefits', { returnObjects: true })).map((b) => <li key={b}>{b}</li>)}
            </ul>
          </div>
          <BetaForm />
        </div>
      </section>
    </StudioLayout>
  )
}
