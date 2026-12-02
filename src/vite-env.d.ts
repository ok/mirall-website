/// <reference types="vite/client" />

declare module '*&as=srcset' {
  const srcset: string
  export default srcset
}

declare module '*&format=webp' {
  const src: string
  export default src
}

/** The site's copy, cut into pieces by the copy-parts plugin in vite.config.ts. */
declare module 'virtual:copy/*' {
  const copy: Record<string, unknown>
  export default copy
}

/** The newest release in the changelog, by the latest-release plugin in vite.config.ts. */
declare module 'virtual:latest-release' {
  const latest: { version: string; date: string }
  export default latest
}
