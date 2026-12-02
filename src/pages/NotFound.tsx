import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import Seo from '../components/Seo'

/**
 * Every path that matches no route. Prerendered to `dist/404.html`, which Vercel serves
 * with a 404 status for any unknown URL, so a mistyped or retired link still lands
 * somewhere that leads back into the site. Kept out of search results and the sitemap.
 */
export default function NotFound() {
  const { t } = useTranslation()
  const links = [
    { to: '/download', label: t('notFound.links.download') },
    { to: '/docs', label: t('notFound.links.docs') },
    { to: '/support', label: t('notFound.links.support') },
    { to: '/contact', label: t('notFound.links.contact') },
    { to: '/changelog', label: t('notFound.links.changelog') },
  ]

  return (
    <>
      <Seo title={t('notFound.seoTitle')} description={t('notFound.text')} path="/404" noindex />
      <Navbar />
      <main className="pt-20">
        <section className="py-24 bg-background">
          <div className="max-w-2xl mx-auto px-8 text-center">
            <span className="uppercase tracking-[0.1em] text-primary font-bold mb-6 block text-sm">
              {t('notFound.label')}
            </span>
            <h1 className="text-5xl font-black font-headline text-on-surface tracking-tighter mb-6">
              {t('notFound.title')}
            </h1>
            <p className="text-xl text-on-surface-variant leading-relaxed mb-10">{t('notFound.text')}</p>
            <Link
              to="/"
              className="inline-block hero-gradient text-on-primary px-7 py-4 rounded-lg font-extrabold hover:shadow-[0_8px_30px_rgba(7,0,108,0.08)] transition-all"
            >
              {t('notFound.home')}
            </Link>
            <ul className="mt-10 flex flex-wrap justify-center gap-x-8 gap-y-3">
              {links.map(({ to, label }) => (
                <li key={to}>
                  <Link to={to} className="text-primary font-bold hover:opacity-80">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
