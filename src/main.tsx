import { StrictMode, type ComponentType } from 'react'
import { matchPath } from 'react-router-dom'
import { createRoot, hydrateRoot } from 'react-dom/client'
import './i18n'
import './index.css'
import App from './App.tsx'
import { lazyComponents, loadRoute } from './lazyComponents'
import { notFoundRoute, routes } from './routes'

const container = document.getElementById('root')!

/**
 * The page in the HTML was prerendered, so it is hydrated, not rendered again: React
 * adopts the markup that is already on screen. Rendering it again would throw that markup
 * away, and every route but Home would show nothing while its lazy chunk downloads.
 *
 * Hydration has to match the markup exactly, so the landing route's chunk, and the
 * parts of the copy it renders, are fetched first and handed in resolved. The HTML
 * preloads both (scripts/prerender.mjs), so the wait is usually zero. Every other route stays lazy and loads on navigation.
 */
async function landingComponents(): Promise<Map<string, ComponentType>> {
  const path = location.pathname.replace(/(.)\/+$/, '$1')
  const route = routes.find((r) => matchPath(r.path, path)) ?? notFoundRoute
  const components = new Map(lazyComponents)
  if (!route.eager) components.set(route.path, (await loadRoute(route)).default)
  return components
}

if (container.hasChildNodes()) {
  landingComponents().then((components) => {
    hydrateRoot(
      container,
      <StrictMode>
        <App components={components} />
      </StrictMode>,
    )
  })
} else {
  // The dev server serves the bare shell, with nothing to hydrate.
  createRoot(container).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
