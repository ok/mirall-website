import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import BrandLogo from './BrandLogo'
import BetaChip from './BetaChip'
import Newsletter from './Newsletter'
import SocialLinks from './SocialLinks'
import { CONSOLE_SIGN_IN_URL } from '../lib/links'

/** A link to a section of a page: scrolls if that page is open, otherwise opens it there. */
function HashLink({ to, className, children }: { to: string; className: string; children: React.ReactNode }) {
  const navigate = useNavigate()
  const location = useLocation()

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault()
    const [path, id] = to.split('#')
    const scroll = () => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
    if (location.pathname === path) {
      scroll()
    } else {
      navigate(to)
      setTimeout(scroll, 100)
    }
  }

  return <a href={to} className={className} onClick={handleClick}>{children}</a>
}

const TONES = {
  light: { footer: 'bg-slate-50', text: 'text-slate-500', link: 'text-slate-500 hover:text-emerald-600', head: 'text-on-surface', rule: 'border-slate-200' },
  dark: { footer: 'bg-[#090b0f] shadow-[inset_0_1px_0_rgba(252,232,210,0.08)]', text: 'text-[#8f939c]', link: 'text-[#8f939c] hover:text-[#fd9c42]', head: 'text-[#fce8d2]', rule: 'border-white/10' },
}

/**
 * One footer on every page, with a column per product: the header says which product a
 * page is about, the footer reaches both from anywhere. Dark is the studios pages; only
 * colours change between tones. The newsletter band
 * rides along above the footer so every page has it; the pages a subscriber lands on
 * from an email turn it off.
 */
export default function Footer({ tone = 'light', newsletter = true }: { tone?: 'light' | 'dark'; newsletter?: boolean }) {
  const { t } = useTranslation()
  const c = TONES[tone]

  return (
    <>
    {newsletter && <Newsletter tone={tone} />}
    <footer className={`${c.footer} w-full py-12 px-8`}>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8 max-w-7xl mx-auto">
        <div className="space-y-4">
          <Link to="/" aria-label="Mirall home" className="inline-block">
            <BrandLogo inverse={tone === 'dark'} />
          </Link>
          <p className={`${c.text} font-body text-sm leading-relaxed`}>{t('footer.tagline')}</p>
        </div>
        <div>
          <p className={`font-bold mb-6 ${c.head}`}>{t('footer.app.title')}</p>
          <ul className="space-y-3 font-body text-sm">
            <li><HashLink className={`${c.link} transition-all`} to="/#features">{t('footer.app.features')}</HashLink></li>
            <li><Link className={`${c.link} transition-all`} to="/download">{t('footer.app.download')}</Link></li>
            <li><Link className={`${c.link} transition-all`} to="/changelog">{t('footer.app.changelog')}</Link></li>
            <li><Link className={`${c.link} transition-all`} to="/docs">{t('footer.app.docs')}</Link></li>
          </ul>
        </div>
        <div>
          <p className={`font-bold mb-6 ${c.head}`}>{t('footer.studios.title')}<BetaChip /></p>
          <ul className="space-y-3 font-body text-sm">
            <li><Link className={`${c.link} transition-all`} to="/studios">{t('footer.studios.overview')}</Link></li>
            <li><Link className={`${c.link} transition-all`} to="/studios/changelog">{t('footer.studios.whatsNew')}</Link></li>
            <li><Link className={`${c.link} transition-all`} to="/studios/documentation">{t('footer.studios.docs')}</Link></li>
            <li><HashLink className={`${c.link} transition-all`} to="/studios#beta">{t('footer.studios.beta')}</HashLink></li>
            <li><a className={`${c.link} transition-all`} href={CONSOLE_SIGN_IN_URL}>{t('footer.studios.signIn')}</a></li>
          </ul>
        </div>
        <div>
          <p className={`font-bold mb-6 ${c.head}`}>{t('footer.resources.title')}</p>
          <ul className="space-y-3 font-body text-sm">
            <li><Link className={`${c.link} transition-all`} to="/support">{t('footer.resources.support')}</Link></li>
            <li><Link className={`${c.link} transition-all`} to="/contact">{t('footer.resources.contact')}</Link></li>
            <li><Link className={`${c.link} transition-all`} to="/security">{t('footer.resources.security')}</Link></li>
          </ul>
        </div>
      </div>
      <div className={`max-w-7xl mx-auto mt-12 pt-8 border-t ${c.rule} flex flex-col gap-4 md:flex-row md:items-center md:justify-between`}>
        {/* The negative margins pull the 40px hit areas out so the glyphs, not their
            padding, line up with the column edges. */}
        <SocialLinks className="flex items-center gap-1 -ml-2 md:order-last md:ml-0 md:-mr-2" tone={tone} />
        <div className={`${c.text} font-body text-sm flex flex-wrap items-center gap-x-4 gap-y-2`}>
          <p>{t('footer.trademark')}</p>
          <nav aria-label={t('footer.legal.label')} className="flex gap-4">
            <Link className={`${c.link} transition-all`} to="/impressum">{t('footer.legal.impressum')}</Link>
            <Link className={`${c.link} transition-all`} to="/privacy">{t('footer.legal.privacy')}</Link>
          </nav>
        </div>
      </div>
    </footer>
    </>
  )
}
