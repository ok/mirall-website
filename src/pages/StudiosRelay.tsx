import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import FeaturePage from '../components/studios/FeaturePage'
import Words from '../components/studios/Words'

/**
 * The relay's feature page, with one band the others don't have: it is set up with the
 * studio as part of the rollout. Setup detail lives in the docs ("Run your own relay").
 */
export default function StudiosRelay() {
  const { t } = useTranslation()
  const title = t('studios.featurePages.relay.delivery.title')
  const items = t('studios.featurePages.relay.delivery.items', { returnObjects: true }) as string[]

  return (
    <FeaturePage slug="relay">
      <section className="st-band st-alt" aria-labelledby="relay-delivery-h">
        <div className="st-wrap">
          <div className="st-deliver">
            <div className="st-deliver-copy">
              <span className="st-eyebrow" data-reveal>{t('studios.featurePages.relay.delivery.eyebrow')}</span>
              <h2 id="relay-delivery-h" data-split>
                <Words text={title} />
                <br />
                <span className="st-dim"><Words text={t('studios.featurePages.relay.delivery.titleLine2')} start={title.split(/\s+/).length} /></span>
              </h2>
              <p className="st-lede" data-reveal>{t('studios.featurePages.relay.delivery.lede')}</p>
              <div data-reveal><Link className="st-btn st-btn-primary" to="/studios#beta">{t('studios.featurePages.relay.delivery.cta')}</Link></div>
            </div>
            <ul className="st-ticks" data-reveal>
              {items.map((item) => <li key={item}>{item}</li>)}
            </ul>
          </div>
          <p className="st-for-it" data-reveal>
            {t('studios.featurePages.relay.delivery.forIt')}{' '}
            <Link to="/docs/guides/run-your-own-relay">{t('studios.featurePages.relay.delivery.forItLink')}</Link>
          </p>
        </div>
      </section>
    </FeaturePage>
  )
}
