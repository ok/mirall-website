import { stripLinks } from './inline'
import { FACEBOOK_URL, GITHUB_URL, INSTAGRAM_URL, X_URL, YOUTUBE_URL } from './links'

export const SITE_URL = 'https://mirall.app'
export const SITE_NAME = 'Mirall'
// The ?v token is a cache bust, not a filename. Slack, WhatsApp, iMessage, X and
// LinkedIn all key their unfurl caches on the full URL and hold it for days to
// weeks, with no public purge for most of them — so replacing a file in place
// leaves everyone who has ever shared a link seeing the old card. Bump this
// whenever scripts/generate-og-image.mjs is re-run and a card looks different.
// It must match the two tags in index.html, which is what a crawler reads.
export const OG_VERSION = '2026-12-12'
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.webp?v=${OG_VERSION}`

// The share card per section; scripts/generate-og-image.mjs draws them. Matched on the
// path's first segment, so a new page inside a section gets its section's card.
const SECTION_OG_IMAGES: Record<string, string> = {
  download: 'download',
  docs: 'docs',
  studios: 'studios',
}

export function ogImageFor(path: string): string {
  const card = SECTION_OG_IMAGES[path.split('/')[1] ?? '']
  return card ? `${SITE_URL}/og/${card}.webp?v=${OG_VERSION}` : DEFAULT_OG_IMAGE
}

// Stable node ids. Without them each schema block declares its own anonymous
// "Mirall", and a search engine has three unrelated nodes that happen to share a
// name rather than one entity described three ways — which is exactly the
// consolidation sameAs below is meant to achieve.
export const ORG_ID = `${SITE_URL}/#organization`
export const WEBSITE_ID = `${SITE_URL}/#website`

type JsonLd = Record<string, unknown>

export function organizationSchema(): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': ORG_ID,
    name: SITE_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}/favicon.svg`,
    // How a search engine ties this name to profiles it already recognises —
    // the standard remedy when a common word resolves to somebody else's entity.
    //
    // Only list a URL that IS this entity. A third-party article about Mirall is
    // a mention, not a profile. The personal GitHub account that hosts the
    // repository is a person, not the project, so it is deliberately absent —
    // claiming it here would blur the entity rather than sharpen it.
    //
    // sameAs gets stronger with each corroborating profile: add them here as they
    // exist (Mastodon, LinkedIn, Wikidata, a package registry listing). The social
    // profiles are the ones the footer links to, from ./links.
    sameAs: [GITHUB_URL, YOUTUBE_URL, INSTAGRAM_URL, FACEBOOK_URL, X_URL],
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Berlin',
      addressCountry: 'DE',
    },
    // The same addresses /contact lists, by what each is for. No hours or response
    // times: Mirall promises none publicly.
    contactPoint: [
      { '@type': 'ContactPoint', contactType: 'customer support', email: 'support@mirall.app', url: `${SITE_URL}/contact`, availableLanguage: ['en', 'de'] },
      { '@type': 'ContactPoint', contactType: 'security', email: 'security@mirall.app', url: `${SITE_URL}/security`, availableLanguage: ['en', 'de'] },
      { '@type': 'ContactPoint', contactType: 'privacy', email: 'privacy@mirall.app', url: `${SITE_URL}/privacy`, availableLanguage: ['en', 'de'] },
      { '@type': 'ContactPoint', contactType: 'general', email: 'hello@mirall.app', url: `${SITE_URL}/contact`, availableLanguage: ['en', 'de'] },
    ],
  }
}

export function websiteSchema(): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    name: SITE_NAME,
    url: SITE_URL,
    publisher: { '@id': ORG_ID },
    inLanguage: 'en',
  }
}

export function softwareApplicationSchema(): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: SITE_NAME,
    description:
      'Send hundreds of gigabytes or terabytes directly between computers — no size caps, no per-GB fees. End-to-end encrypted. No cloud, no accounts, no telemetry.',
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'macOS, Windows, Linux',
    url: SITE_URL,
    downloadUrl: `${SITE_URL}/download`,
    // Open-source signals: schema.org properties search engines use to recognise
    // a project as such.
    codeRepository: GITHUB_URL,
    license: 'https://www.gnu.org/licenses/agpl-3.0.html',
    isAccessibleForFree: true,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'EUR',
    },
    featureList: [
      'Direct device-to-device file transfer',
      'End-to-end encrypted',
      'No cloud storage',
      'Supports files up to multi-terabyte',
      'Resumable transfers',
      'No accounts required',
      'Local-first — works offline',
    ],
    publisher: { '@id': ORG_ID },
  }
}

export function faqPageSchema(items: Array<{ question: string; answer: string }>): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        // Answers may carry [label](url) markup for the on-page render; structured
        // data takes the prose only.
        text: stripLinks(item.answer),
      },
    })),
  }
}

export function howToSchema(
  name: string,
  description: string,
  steps: Array<{ title: string; description: string }>,
): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name,
    description,
    step: steps.map((step, i) => ({
      '@type': 'HowToStep',
      position: i + 1,
      name: step.title,
      text: step.description,
    })),
  }
}

export function breadcrumbSchema(items: Array<{ name: string; path: string }>): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: `${SITE_URL}${item.path}`,
    })),
  }
}

/** One release's notes: an article about a version of the app, dated the day it shipped. */
export function releaseNotesSchema(release: { version: string; date: string }, description: string, path: string): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: `Mirall ${release.version} release notes`,
    description,
    url: `${SITE_URL}${path}`,
    datePublished: release.date,
    dateModified: release.date,
    inLanguage: 'en',
    // Named here as well as by id: the Organization node itself is only on the home page.
    author: { '@type': 'Organization', '@id': ORG_ID, name: SITE_NAME, url: SITE_URL },
    publisher: { '@type': 'Organization', '@id': ORG_ID, name: SITE_NAME, url: SITE_URL },
    about: {
      '@type': 'SoftwareApplication',
      name: SITE_NAME,
      softwareVersion: release.version,
      operatingSystem: 'macOS, Windows, Linux',
      applicationCategory: 'BusinessApplication',
    },
  }
}

/** The app as offered for one operating system: its own download page. */
export function platformDownloadSchema(opts: {
  operatingSystem: string
  version: string
  downloadPaths: string[]
  path: string
}): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: SITE_NAME,
    url: `${SITE_URL}${opts.path}`,
    applicationCategory: 'BusinessApplication',
    operatingSystem: opts.operatingSystem,
    softwareVersion: opts.version,
    downloadUrl: opts.downloadPaths.map((p) => `${SITE_URL}${p}`),
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
    publisher: { '@type': 'Organization', '@id': ORG_ID, name: SITE_NAME, url: SITE_URL },
  }
}
