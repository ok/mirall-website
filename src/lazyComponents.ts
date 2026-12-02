import { lazy, type ComponentType } from 'react'
import { notFoundRoute, routes } from './routes'

/** Code-split on the client — one chunk per route, fetched on navigation. */
export const lazyComponents = new Map<string, ComponentType>(
  [...routes, notFoundRoute].map((r) => [r.path, r.eager ?? lazy(r.load)]),
)
