import { Suspense, useEffect, createElement, type ComponentType } from 'react'
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import { notFoundRoute, routes } from './routes'
import { lazyComponents } from './lazyComponents'

function ScrollToTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (!hash) window.scrollTo({ top: 0, left: 0 })
  }, [pathname, hash])
  return null
}

/**
 * `components` is injectable because the prerender must pass *resolved*
 * modules. `renderToString` does not wait on a suspended boundary, so rendering
 * the lazy map on the server emits the `null` fallback — a full-size HTML file
 * with an empty page inside it.
 */
export function AppRoutes({
  components = lazyComponents,
}: {
  components?: Map<string, ComponentType>
}) {
  return (
    <>
      <ScrollToTop />
      <Suspense fallback={null}>
        <Routes>
          {routes.map((r) => (
            <Route key={r.path} path={r.path} element={createElement(components.get(r.path)!)} />
          ))}
          <Route path={notFoundRoute.path} element={createElement(components.get(notFoundRoute.path)!)} />
        </Routes>
      </Suspense>
    </>
  )
}

/**
 * `components` lets `main.tsx` hand in the landing route already resolved, so the first
 * render matches the prerendered HTML instead of suspending on its chunk.
 */
export default function App({ components }: { components?: Map<string, ComponentType> }) {
  return (
    <BrowserRouter>
      <AppRoutes components={components} />
    </BrowserRouter>
  )
}
