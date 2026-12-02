import { useTranslation } from 'react-i18next'
import { FacebookLogo, InstagramLogo, XLogo, YoutubeLogo } from '@phosphor-icons/react'
import GithubMark from './GithubMark'
import { FACEBOOK_URL, GITHUB_URL, INSTAGRAM_URL, X_URL, YOUTUBE_URL } from '../lib/links'

const LINK_CLASS = 'flex items-center justify-center w-10 h-10 rounded-lg transition-colors'
const TONE_CLASS = {
  light: 'text-slate-600 hover:text-emerald-500 hover:bg-surface-container-low',
  dark: 'text-[#8f939c] hover:text-[#fd9c42] hover:bg-white/5',
}

export default function SocialLinks({ className, tone = 'light' }: { className: string; tone?: 'light' | 'dark' }) {
  const { t } = useTranslation()
  const links = [
    { href: GITHUB_URL, label: t('nav.githubAria'), icon: <GithubMark size={22} /> },
    { href: YOUTUBE_URL, label: t('nav.youtubeAria'), icon: <YoutubeLogo size={24} weight="bold" aria-hidden="true" /> },
    { href: INSTAGRAM_URL, label: t('nav.instagramAria'), icon: <InstagramLogo size={24} weight="bold" aria-hidden="true" /> },
    { href: FACEBOOK_URL, label: t('nav.facebookAria'), icon: <FacebookLogo size={24} weight="bold" aria-hidden="true" /> },
    { href: X_URL, label: t('nav.xAria'), icon: <XLogo size={22} weight="bold" aria-hidden="true" /> },
  ]

  return (
    <div className={className}>
      {links.map(({ href, label, icon }) => (
        <a
          key={href}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={label}
          title={label}
          className={`${LINK_CLASS} ${TONE_CLASS[tone]}`}
        >
          {icon}
        </a>
      ))}
    </div>
  )
}
