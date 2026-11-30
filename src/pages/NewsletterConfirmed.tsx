import NewsletterNotice from '../components/NewsletterNotice'

/** Where the link in the confirmation email ends up. */
export default function NewsletterConfirmed() {
  return <NewsletterNotice ns="newsletter.confirmed" path="/newsletter/confirmed" />
}
