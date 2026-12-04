import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { imagetools } from 'vite-imagetools'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { COPY_PARTS, splitCopy } from './src/i18n/copyParts'

function preloadCriticalFonts(): Plugin {
  return {
    name: 'preload-critical-fonts',
    enforce: 'post',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        if (!ctx.bundle) return html
        const preloads: string[] = []
        for (const fileName of Object.keys(ctx.bundle)) {
          if (/(plus-jakarta-sans|manrope)-latin-wght-normal-[^.]+\.woff2$/.test(fileName)) {
            preloads.push(
              `<link rel="preload" href="/${fileName}" as="font" type="font/woff2" crossorigin>`
            )
          }
        }
        return html.replace('</head>', `  ${preloads.join('\n  ')}\n  </head>`)
      },
    },
  }
}

/**
 * Serves the site's copy in pieces: `virtual:copy/core` for every page and
 * `virtual:copy/<part>` per part of src/i18n/copyParts.ts. They are cut from the same
 * files src/i18n/resources.ts loads whole for the prerender, so the two cannot drift.
 */
function copyParts(): Plugin {
  const PREFIX = 'virtual:copy/'
  const files = {
    en: fileURLToPath(new URL('./src/i18n/locales/en.json', import.meta.url)),
    studiosDocs: fileURLToPath(new URL('./src/i18n/locales/studios-docs.en.json', import.meta.url)),
    studiosChangelog: fileURLToPath(new URL('./src/i18n/locales/studios-changelog.en.json', import.meta.url)),
  }
  return {
    name: 'copy-parts',
    resolveId(id) {
      if (id.startsWith(PREFIX)) return `\0${id}`
    },
    load(id) {
      if (!id.startsWith(`\0${PREFIX}`)) return
      const name = id.slice(PREFIX.length + 1)
      for (const file of Object.values(files)) this.addWatchFile(file)
      // The same merge as src/i18n/resources.ts.
      const all = {
        ...JSON.parse(readFileSync(files.en, 'utf8')),
        studiosDocs: JSON.parse(readFileSync(files.studiosDocs, 'utf8')),
        studiosChangelog: JSON.parse(readFileSync(files.studiosChangelog, 'utf8')),
      }
      const { core, parts } = splitCopy(all)
      const copy = name === 'core' ? core : parts[name as keyof typeof COPY_PARTS]
      if (!copy) this.error(`unknown copy part "${name}" — see src/i18n/copyParts.ts`)
      // JSON.parse of a string literal parses faster than the same object as JS.
      return `export default JSON.parse(${JSON.stringify(JSON.stringify(copy))})`
    },
  }
}

/**
 * `virtual:latest-release`: the newest release's version and date, taken from the
 * changelog at build time. The per-OS download pages show them without loading the
 * changelog's copy, which is most of a megabyte of release notes.
 */
function latestRelease(): Plugin {
  const ID = 'virtual:latest-release'
  const file = fileURLToPath(new URL('./src/i18n/locales/en.json', import.meta.url))
  return {
    name: 'latest-release',
    resolveId(id) {
      if (id === ID) return `\0${ID}`
    },
    load(id) {
      if (id !== `\0${ID}`) return
      this.addWatchFile(file)
      const latest = JSON.parse(readFileSync(file, 'utf8')).changelog?.releases?.[0]
      if (!latest?.version || !latest?.date) this.error('en.json has no changelog.releases[0] with a version and a date')
      return `export default ${JSON.stringify({ version: latest.version, date: latest.date })}`
    },
  }
}

function inlineCss(): Plugin {
  return {
    name: 'inline-css',
    apply: 'build',
    enforce: 'post',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        if (!ctx.bundle) return html
        let cssContents = ''
        const cssFiles: string[] = []
        for (const [fileName, chunk] of Object.entries(ctx.bundle)) {
          if (fileName.endsWith('.css') && chunk.type === 'asset') {
            const source = chunk.source
            cssContents += typeof source === 'string' ? source : Buffer.from(source).toString()
            cssFiles.push(fileName)
          }
        }
        if (!cssContents) return html
        for (const fileName of cssFiles) {
          delete ctx.bundle[fileName]
        }
        let out = html.replace(/\s*<link\s+rel="stylesheet"[^>]+href="[^"]+\.css"[^>]*>/g, '')
        out = out.replace('</head>', `<style>${cssContents}</style></head>`)
        return out
      },
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), imagetools(), copyParts(), latestRelease(), preloadCriticalFonts(), inlineCss()],
  build: {
    // scripts/prerender.mjs reads this to preload each route's own chunk, then deletes it.
    manifest: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return
          if (id.includes('react-i18next') || id.includes('i18next')) return 'vendor-i18n'
          if (id.includes('react-router')) return 'vendor-router'
          if (id.includes('/react/') || id.includes('/react-dom/') || id.includes('/scheduler/')) {
            return 'vendor-react'
          }
        },
      },
    },
  },
})
