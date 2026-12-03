import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router-dom'
import { AppleLogo, LinuxLogo, WindowsLogo, type Icon } from '@phosphor-icons/react'
import latest from 'virtual:latest-release'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import Seo from '../components/Seo'
import { CodeBlock, RichText, Steps } from '../components/docs/blocks'
import NotFound from './NotFound'
import { breadcrumbSchema, platformDownloadSchema } from '../lib/schema'
import { formatDate, releasePath } from '../lib/changelog'

type Os = 'mac' | 'windows' | 'linux'

const OS: Record<Os, { Icon: Icon; operatingSystem: string }> = {
  mac: { Icon: AppleLogo, operatingSystem: 'macOS 12 or later' },
  windows: { Icon: WindowsLogo, operatingSystem: 'Windows 10 version 1903 or later, Windows 11' },
  linux: { Icon: LinuxLogo, operatingSystem: 'Linux' },
}

interface OsCopy {
  seoTitle: string
  seoDescription: string
  title: string
  intro: string
  builds: Array<{ platform: string; label: string }>
  which?: string
  /** Installing through a package manager instead (Homebrew on the Mac): a line, then the command. */
  packageManager?: { text: string; command: string }
  requires: string
  package: string
  signing: string
  updates: string
  steps: Array<{ title: string; text: string }>
}

/**
 * /download/mac, /download/windows and /download/linux: one operating system's builds, with
 * what a person checks before installing (requirements, package, signing, updates) and how
 * to install. The buttons go through the same /download/<platform> redirects as /download.
 *
 * The version is the changelog's newest release (virtual:latest-release). stage carries the
 * next release's notes before release day, so stage shows it early; main, which is live,
 * gets it on the day the builds go out.
 */
export default function DownloadOs() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const os = pathname.replace(/\/$/, '').split('/')[2] as Os
  if (!(os in OS)) return <NotFound />

  const copy = t(`downloadPages.${os}`, { returnObjects: true }) as unknown as OsCopy
  const { Icon } = OS[os]
  const path = `/download/${os}`
  const others = (Object.keys(OS) as Os[]).filter((o) => o !== os)

  const facts: Array<{ label: string; value: React.ReactNode }> = [
    {
      label: t('downloadPages.labels.version'),
      value: (
        <>
          {t('downloadPages.labels.released', { version: latest.version, date: formatDate(latest.date) })} ·{' '}
          <Link to={releasePath(latest.version)} className="text-primary font-semibold hover:text-emerald-500 transition-colors">
            {t('downloadPages.labels.releaseNotes')}
          </Link>
        </>
      ),
    },
    { label: t('downloadPages.labels.requires'), value: <RichText text={copy.requires} /> },
    { label: t('downloadPages.labels.package'), value: <RichText text={copy.package} /> },
    { label: t('downloadPages.labels.signing'), value: <RichText text={copy.signing} /> },
    {
      label: t('downloadPages.labels.updates'),
      value: (
        <>
          <RichText text={copy.updates} /> <RichText text={t('downloadPages.notifyMe')} />
        </>
      ),
    },
  ]

  return (
    <>
      <Seo
        title={copy.seoTitle}
        description={copy.seoDescription}
        path={path}
        jsonLd={[
          breadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Download', path: '/download' },
            { name: copy.title, path },
          ]),
          platformDownloadSchema({
            operatingSystem: OS[os].operatingSystem,
            version: latest.version,
            downloadPaths: copy.builds.map((b) => `/download/${b.platform}`),
            path,
          }),
        ]}
      />
      <Navbar />
      <main className="pt-20">
        <section className="py-24 bg-background">
          <div className="max-w-3xl mx-auto px-8">
            <nav aria-label="Breadcrumb" className="uppercase tracking-[0.1em] text-primary font-bold mb-6 text-sm">
              <Link to="/download" className="hover:text-emerald-500 transition-colors">
                {t('download.label')}
              </Link>
            </nav>
            <h1 className="flex items-center gap-4 text-5xl font-black font-headline text-on-surface tracking-tighter mb-6">
              <Icon size={48} weight="regular" className="text-primary shrink-0" aria-hidden="true" />
              {copy.title}
            </h1>
            <p className="text-xl text-on-surface-variant leading-relaxed mb-10">{copy.intro}</p>

            <div className="flex flex-wrap gap-4 mb-6">
              {copy.builds.map((b) => (
                <a
                  key={b.platform}
                  href={`/download/${b.platform}`}
                  className="inline-flex items-center gap-3 hero-gradient text-on-primary px-8 py-4 rounded-lg font-black text-lg ambient-shadow hover:scale-105 transition-transform"
                >
                  <Icon size={26} weight="regular" aria-hidden="true" />
                  {b.label}
                </a>
              ))}
            </div>
            {copy.which && (
              <p className={`text-on-surface-variant leading-relaxed ${copy.packageManager ? 'mb-8' : 'mb-14'}`}>
                <RichText text={copy.which} />
              </p>
            )}
            {copy.packageManager && (
              <div className="mb-8">
                <p className="text-on-surface-variant leading-relaxed mb-3">
                  <RichText text={copy.packageManager.text} />
                </p>
                <CodeBlock text={copy.packageManager.command} language="sh" />
              </div>
            )}

            <dl className="rounded-2xl bg-surface-container-low px-8 py-4 mb-16">
              {facts.map((f) => (
                <div key={f.label} className="py-4 sm:grid sm:grid-cols-[10rem_1fr] sm:gap-6">
                  <dt className="font-bold text-on-surface mb-1 sm:mb-0">{f.label}</dt>
                  <dd className="text-on-surface-variant leading-relaxed">{f.value}</dd>
                </div>
              ))}
            </dl>

            <h2 className="text-2xl font-black font-headline text-on-surface mb-6">{t('downloadPages.labels.install')}</h2>
            <Steps items={copy.steps} />

            <h2 className="text-2xl font-black font-headline text-on-surface mt-16 mb-6">
              {t('downloadPages.labels.otherPlatforms')}
            </h2>
            <ul className="flex flex-wrap gap-x-8 gap-y-3 font-semibold">
              {others.map((o) => {
                const OtherIcon = OS[o].Icon
                return (
                  <li key={o}>
                    <Link to={`/download/${o}`} className="inline-flex items-center gap-2 text-primary hover:text-emerald-500 transition-colors">
                      <OtherIcon size={20} weight="regular" aria-hidden="true" />
                      {t(`downloadPages.${o}.title`)}
                    </Link>
                  </li>
                )
              })}
              <li>
                <Link to="/download" className="text-primary hover:text-emerald-500 transition-colors">
                  {t('downloadPages.labels.allDownloads')}
                </Link>
              </li>
            </ul>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
