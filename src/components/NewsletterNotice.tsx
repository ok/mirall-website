import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { Check } from '@phosphor-icons/react'
import BrandLogo from './BrandLogo'
import Seo from './Seo'

/**
 * The shell of the pages a subscriber lands on from a newsletter email: the logo, one
 * card with the same two ways on (the site, the download), the two legal links. Nothing links to these pages and they are kept out of
 * search results and the sitemap; they carry no address, because the redirect that
 * leads here carries none.
 */
export default function NewsletterNotice({ ns, path, children }: { ns: string; path: string; children?: ReactNode }) {
  const { t } = useTranslation()

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-surface font-body">
      <Seo title={t(`${ns}.seoTitle`)} description={t(`${ns}.text`)} path={path} noindex />
      <header className="px-8 py-6">
        <Link to="/" aria-label="Mirall home" className="inline-block">
          <BrandLogo />
        </Link>
      </header>
      <main className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-[32.5rem] bg-surface-container-lowest rounded-xl p-8 sm:p-12 ambient-shadow flex flex-col gap-6">
          <div aria-hidden="true" className="size-14 rounded-lg bg-primary-container/15 text-primary flex items-center justify-center">
            <Check weight="bold" className="size-7" />
          </div>
          <div className="flex flex-col gap-3">
            <h1 className="font-headline font-extrabold text-[2rem] leading-tight tracking-[-0.02em]">{t(`${ns}.title`)}</h1>
            <p className="text-on-surface-variant leading-relaxed">{t(`${ns}.text`)}</p>
          </div>
          {children}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link to="/" className="hero-gradient text-on-primary px-7 py-4 rounded-lg font-extrabold hover:shadow-[0_8px_30px_rgba(7,0,108,0.08)] transition-all">
              {t('newsletter.home')}
            </Link>
            <Link to="/download" className="text-primary font-bold py-4 hover:opacity-80">
              {t('newsletter.download')}
            </Link>
          </div>
        </div>
      </main>
      <footer className="px-8 py-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-500">
        <Link className="hover:text-emerald-600 transition-all" to="/impressum">{t('footer.legal.impressum')}</Link>
        <Link className="hover:text-emerald-600 transition-all" to="/privacy">{t('footer.legal.privacy')}</Link>
      </footer>
    </div>
  )
}
