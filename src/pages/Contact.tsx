import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, Check, Copy, EnvelopeSimple } from '@phosphor-icons/react'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import Seo from '../components/Seo'
import SocialLinks from '../components/SocialLinks'
import { RichText } from '../components/docs/blocks'
import { breadcrumbSchema } from '../lib/schema'

/** One box on the page: what someone needs, and the one channel that serves it best. */
interface ContactRoute {
  title: string
  text: string
  email?: string
  links: { label: string; to: string }[]
}

const LINK_CLASS = 'inline-flex items-center gap-1.5 text-primary hover:text-emerald-500 transition-colors font-medium'

/**
 * The address as a mailto link, with a copy button beside it: a mailto link does nothing
 * for someone whose mail lives in a browser tab. Without JavaScript the link still works.
 */
function Email({ email }: { email: string }) {
  const { t } = useTranslation()
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard refused (insecure context, permissions): the address is on screen to select.
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2 mb-4">
      <a href={`mailto:${email}`} className="inline-flex items-center gap-2 font-bold text-on-surface hover:text-primary transition-colors">
        <EnvelopeSimple size={18} weight="bold" aria-hidden="true" />
        {email}
      </a>
      <button
        type="button"
        onClick={copy}
        aria-label={t('contact.copyAria', { email })}
        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-sm font-medium text-on-surface-variant bg-surface-container-low hover:bg-surface-container-high transition-colors"
      >
        {copied ? <Check size={14} weight="bold" aria-hidden="true" /> : <Copy size={14} weight="bold" aria-hidden="true" />}
        <span aria-live="polite">{copied ? t('contact.copied') : t('contact.copy')}</span>
      </button>
    </div>
  )
}

/** Internal pages through the router; a #anchor or another site as a plain link, so the browser scrolls or leaves. */
function RouteLink({ label, to }: { label: string; to: string }) {
  if (to.startsWith('http')) {
    return (
      <a href={to} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>
        <ArrowUpRight size={16} weight="bold" aria-hidden="true" />
        {label}
      </a>
    )
  }
  if (to.includes('#')) {
    return (
      <a href={to} className={LINK_CLASS}>
        <ArrowRight size={16} weight="bold" aria-hidden="true" />
        {label}
      </a>
    )
  }
  return (
    <Link to={to} className={LINK_CLASS}>
      <ArrowRight size={16} weight="bold" aria-hidden="true" />
      {label}
    </Link>
  )
}

export default function Contact() {
  const { t } = useTranslation()
  const routes = t('contact.routes', { returnObjects: true }) as unknown as ContactRoute[]

  return (
    <>
      <Seo
        title={t('contact.seoTitle')}
        description={t('contact.seoDescription')}
        path="/contact"
        jsonLd={breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Contact', path: '/contact' },
        ])}
      />
      <Navbar />
      <main className="pt-20">
        <section className="py-24 bg-background">
          <div className="max-w-5xl mx-auto px-8">
            <span className="uppercase tracking-[0.1em] text-primary font-bold mb-6 block text-sm">
              {t('contact.title')}
            </span>
            <h1 className="text-5xl font-black font-headline text-on-surface tracking-tighter mb-6">
              {t('contact.heading')}
            </h1>
            <p className="text-xl text-on-surface-variant leading-relaxed mb-16 max-w-2xl">
              {t('contact.intro')}
            </p>

            <ul className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {routes.map((route) => (
                <li key={route.title} className="bg-surface-container-low rounded-xl p-8 flex flex-col">
                  <h2 className="text-xl font-bold font-headline text-on-surface mb-3">{route.title}</h2>
                  <RichText text={route.text} className="block text-on-surface-variant leading-relaxed mb-6" />
                  <div className="mt-auto">
                    {route.email && <Email email={route.email} />}
                    {route.links.length > 0 && (
                      <ul className="space-y-2">
                        {route.links.map((link) => (
                          <li key={link.to}><RouteLink {...link} /></li>
                        ))}
                      </ul>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="py-16 bg-surface-container-low">
          <div className="max-w-5xl mx-auto px-8 flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-lg font-bold font-headline text-on-surface mb-2">{t('contact.follow')}</h2>
              <SocialLinks className="flex items-center gap-1 -ml-2" />
            </div>
            <p className="text-on-surface-variant leading-relaxed max-w-md">
              {t('contact.company')}{' '}
              <Link to="/impressum" className="text-primary font-medium hover:text-emerald-500 transition-colors">
                {t('contact.impressum')}
              </Link>
            </p>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
