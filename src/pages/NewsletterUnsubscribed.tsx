import { useTranslation } from 'react-i18next'
import NewsletterNotice from '../components/NewsletterNotice'

/** Where the unsubscribe link in a newsletter ends up. */
export default function NewsletterUnsubscribed() {
  const { t } = useTranslation()

  return (
    <NewsletterNotice ns="newsletter.unsubscribed" path="/newsletter/unsubscribed">
      <p className="text-on-surface-variant leading-relaxed">
        {t('newsletter.unsubscribed.mistake')}{' '}
        <a href="/#newsletter" className="text-primary font-bold underline underline-offset-4 hover:opacity-80">
          {t('newsletter.unsubscribed.again')}
        </a>
      </p>
    </NewsletterNotice>
  )
}
