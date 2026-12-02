import type { ComponentType } from 'react'
import Home from './pages/Home'
import type { CopyPart } from './i18n/copyParts'

export interface RouteDef {
  path: string
  load: () => Promise<{ default: ComponentType }>
  /**
   * Rendered directly instead of through `lazy()` on the client. Home is in the
   * main bundle already, so routing it through a lazy boundary would add a
   * chunk fetch to the landing page for no gain.
   */
  eager?: ComponentType
  /**
   * The parts of the copy this page uses beyond the core (src/i18n/copyParts.ts), loaded
   * with the route. The build fails if a page renders differently without them.
   */
  copy?: CopyPart[]
}

/**
 * The single source of truth for the site's routes. `App` builds the client
 * router from this, and `scripts/prerender.mjs` walks the same array — so a
 * route added here is prerendered automatically rather than silently shipping
 * as an empty shell.
 */
export const routes: RouteDef[] = [
  { path: '/', load: () => import('./pages/Home'), eager: Home },
  { path: '/docs', load: () => import('./pages/docs/Hub'), copy: ['docsHub'] },
  { path: '/docs/tutorials', load: () => import('./pages/docs/Tutorials'), copy: ['docsTutorials'] },
  { path: '/docs/guides', load: () => import('./pages/docs/Guides'), copy: ['docsGuides'] },
  { path: '/docs/reference', load: () => import('./pages/docs/Reference'), copy: ['docsReference'] },
  { path: '/docs/explanation', load: () => import('./pages/docs/Explanation'), copy: ['docsExplanation'] },
  { path: '/changelog', load: () => import('./pages/Changelog'), copy: ['changelog'] },
  { path: '/support', load: () => import('./pages/Support'), copy: ['support'] },
  { path: '/download', load: () => import('./pages/Download') },
  { path: '/preview', load: () => import('./pages/Preview') },
  { path: '/privacy', load: () => import('./pages/Privacy'), copy: ['privacy'] },
  { path: '/impressum', load: () => import('./pages/Impressum'), copy: ['impressum'] },
  { path: '/security', load: () => import('./pages/Security'), copy: ['security'] },
  { path: '/newsletter/confirmed', load: () => import('./pages/NewsletterConfirmed') },
  { path: '/newsletter/unsubscribed', load: () => import('./pages/NewsletterUnsubscribed') },
  { path: '/studios', load: () => import('./pages/Studios'), copy: ['studios'] },
  { path: '/studios/relay', load: () => import('./pages/StudiosRelay'), copy: ['studios'] },
  { path: '/studios/documentation', load: () => import('./pages/studios-docs/Hub'), copy: ['studiosDocs'] },
  { path: '/studios/documentation/tutorials', load: () => import('./pages/studios-docs/Tutorials'), copy: ['studiosDocs'] },
  { path: '/studios/documentation/guides', load: () => import('./pages/studios-docs/Guides'), copy: ['studiosDocs'] },
  { path: '/studios/documentation/reference', load: () => import('./pages/studios-docs/Reference'), copy: ['studiosDocs'] },
  { path: '/studios/documentation/explanation', load: () => import('./pages/studios-docs/Explanation'), copy: ['studiosDocs'] },
]

/**
 * Every path no route above matches. Kept out of `routes` because it is not a page
 * with an address: the prerender writes it to `dist/404.html`, which Vercel serves,
 * with a 404 status, for any unknown URL.
 */
export const notFoundRoute: RouteDef = {
  path: '*',
  load: () => import('./pages/NotFound'),
}
