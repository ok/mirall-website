import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import Seo from '../components/Seo'
import { RichText } from '../components/docs/blocks'
import SendToComputer from '../components/SendToComputer'
import { breadcrumbSchema } from '../lib/schema'
import { detectPlatform, type Platform } from '../lib/detectPlatform'
import { useHandheld } from '../lib/handheld'
import { AppleLogo, WindowsLogo, LinuxLogo, Download as DownloadIcon, type Icon } from '@phosphor-icons/react'

interface PlatformInfo {
  key: Platform
  Icon: Icon
  translationKey: string
  format: string
  installKey: string
}

const platforms: PlatformInfo[] = [
  { key: 'darwin-arm64', Icon: AppleLogo, translationKey: 'download.platforms.macArm', format: '.dmg', installKey: 'download.install.mac' },
  { key: 'darwin-x64', Icon: AppleLogo, translationKey: 'download.platforms.macIntel', format: '.dmg', installKey: 'download.install.mac' },
  { key: 'win32-x64', Icon: WindowsLogo, translationKey: 'download.platforms.windows', format: '.msix', installKey: 'download.install.windows' },
  { key: 'linux-x64', Icon: LinuxLogo, translationKey: 'download.platforms.linuxX64', format: '.AppImage', installKey: 'download.install.linux' },
  { key: 'linux-arm64', Icon: LinuxLogo, translationKey: 'download.platforms.linuxArm', format: '.AppImage', installKey: 'download.install.linux' },
]

export default function Download() {
  const { t } = useTranslation()
  // undefined until detection has run: the prerendered page and the first client render
  // know nothing about the visitor, so both leave the main action's slot empty.
  const [detected, setDetected] = useState<Platform | null | undefined>(undefined)
  const handheld = useHandheld()

  useEffect(() => {
    let cancelled = false
    detectPlatform().then(p => { if (!cancelled) setDetected(p) })
    return () => { cancelled = true }
  }, [])

  // An iPad passes for a Mac, so a handheld never gets a platform of its own.
  const target = handheld ? null : detected
  // A computer whose platform can't be told gets no main action, only the list.
  const slotEmpty = !handheld && detected === null

  return (
    <>
      <Seo
        title="Download Mirall for Mac, Windows, Linux"
        description="Secure large file transfer app for desktop. End-to-end encrypted, runs on macOS, Windows, and Linux. Free to use — download now."
        path="/download"
        jsonLd={breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Download', path: '/download' },
        ])}
      />
      <Navbar />
      <main className="pt-20">
        <section className="py-24 bg-background">
          <div className="max-w-4xl mx-auto px-8 text-center">
            <span className="uppercase tracking-[0.1em] text-primary font-bold mb-6 block text-sm">
              {t('download.label')}
            </span>
            <h1 className="text-5xl font-black font-headline text-on-surface tracking-tighter mb-6">
              {t('download.title')}
            </h1>
            <p className="text-xl text-on-surface-variant leading-relaxed mb-8 max-w-2xl mx-auto">
              {t('download.description')}
            </p>
            {/* The main action: a download for this computer's platform, or on a phone,
                a way to send the link to a computer. Which one is only known after the
                page loads, so every variant is rendered into one grid cell and the slot
                takes the height of the tallest. Detection then only makes one visible,
                and nothing below it moves (see .dl-slot in index.css). */}
            <div className={`dl-slot mb-16${slotEmpty ? ' is-empty' : ''}`}>
              {platforms.map(platform => {
                const PlatformIcon = platform.Icon
                return (
                  <div
                    key={platform.key}
                    className={`dl-desktop${target === platform.key ? ' is-active' : ''}`}
                    aria-hidden={target !== platform.key}
                  >
                    <a
                      href={`/download/${platform.key}`}
                      tabIndex={target === platform.key ? undefined : -1}
                      className="inline-flex items-center gap-3 hero-gradient text-on-primary px-10 py-5 rounded-lg font-black text-lg ambient-shadow hover:scale-105 transition-transform"
                    >
                      <PlatformIcon size={32} weight="regular" />
                      {t('download.downloadFor', { platform: t(platform.translationKey) })}
                    </a>
                    <RichText
                      text={t(platform.installKey)}
                      className="block text-sm text-on-surface-variant leading-relaxed mt-6 max-w-lg mx-auto"
                    />
                  </div>
                )
              })}
              <div className={`dl-handheld max-w-lg mx-auto w-full${handheld ? ' is-active' : ''}`} aria-hidden={!handheld}>
                <SendToComputer />
              </div>
            </div>

            <div>
              <p className="text-on-surface-variant font-semibold mb-8">
                {t(handheld ? 'download.anotherComputer' : 'download.allPlatforms')}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl mx-auto">
                {platforms.map(platform => {
                  const PlatformIcon = platform.Icon
                  return (
                    <a
                      key={platform.key}
                      href={`/download/${platform.key}`}
                      className="flex items-center gap-4 px-6 py-4 rounded-lg border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low transition-colors text-left"
                    >
                      <PlatformIcon size={28} weight="regular" className="text-primary" />
                      <div>
                        <span className="font-bold text-on-surface block">{t(platform.translationKey)}</span>
                        <span className="text-sm text-on-surface-variant">{platform.format}</span>
                      </div>
                      <DownloadIcon size={22} weight="regular" className="text-on-surface-variant ml-auto" />
                    </a>
                  )
                })}
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
