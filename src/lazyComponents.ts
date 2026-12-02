import { lazy, type ComponentType } from 'react'
import { notFoundRoute, routes, type RouteDef } from './routes'
import { loadCopy } from './i18n/loadCopy'

/** A route's module together with the parts of the copy it renders, fetched side by side. */
export async function loadRoute(route: RouteDef): Promise<{ default: ComponentType }> {
  const [mod] = await Promise.all([route.load(), ...(route.copy ?? []).map(loadCopy)])
  return mod
}

/** Code-split on the client — one chunk per route, fetched on navigation. */
export const lazyComponents = new Map<string, ComponentType>(
  [...routes, notFoundRoute].map((r) => [r.path, r.eager ?? lazy(() => loadRoute(r))]),
)
