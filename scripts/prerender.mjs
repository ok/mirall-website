/**
 * Renders every route in `src/routes.ts` to a real HTML file at build time.
 *
 * Runs after `vite build`, so the shell it works from is the *built*
 * index.html — the one the `inlineCss` and `preloadCriticalFonts` plugins have
 * already rewritten. Reading the source index.html instead would drop the
 * inlined stylesheet and ship every prerendered page unstyled.
 *
 * Metadata handling is the part that earns its complexity. React 19 hoists
 * <title>/<meta> into document.head as a *client DOM* operation; rendering to a
 * string has no document, so Seo.tsx's tags come back inline in the markup. Left
 * alone they would sit in <body> while the shell's hardcoded homepage tags stayed
 * in <head> — every page would still unfurl as the homepage, which is the exact
 * symptom this change exists to fix. So: strip the shell's page-specific tags,
 * lift the rendered ones out of the body, and splice them into the head.
 */
import { readFile, writeFile, mkdir, rm, stat } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')

/** Tags Seo.tsx owns per page. The shell's copies are homepage-specific. */
const PAGE_META = [
  /\s*<title>[\s\S]*?<\/title>/gi,
  /\s*<meta\s+name="description"[^>]*>/gi,
  /\s*<meta\s+name="robots"[^>]*>/gi,
  /\s*<meta\s+property="og:[^"]*"[^>]*>/gi,
  /\s*<meta\s+name="twitter:[^"]*"[^>]*>/gi,
  /\s*<link\s+rel="canonical"[^>]*>/gi,
]

/**
 * Same tags, as they come back out of renderToString. These are the ones React 19 itself
 * hoists into <head>, and on hydration it looks for them there, so that is where they go.
 *
 * JSON-LD is deliberately absent. React does not hoist a <script>: it hydrates it where
 * the component rendered it, in the body. Moving it to <head> made every page with
 * structured data fail hydration (React error #418) and re-render from scratch. Search
 * engines read JSON-LD anywhere in the document.
 */
const HOISTABLE = [
  /<title>[\s\S]*?<\/title>/gi,
  /<meta\s+name="description"[^>]*\/?>/gi,
  /<meta\s+name="robots"[^>]*\/?>/gi,
  /<meta\s+property="og:[^"]*"[^>]*\/?>/gi,
  /<meta\s+name="twitter:[^"]*"[^>]*\/?>/gi,
  /<link\s+rel="canonical"[^>]*\/?>/gi,
]

function extractHoistable(markup) {
  const found = []
  let body = markup
  for (const re of HOISTABLE) {
    body = body.replace(re, (m) => {
      found.push(m)
      return ''
    })
  }
  return { body, head: found }
}

function stripShellMeta(html) {
  const headEnd = html.indexOf('</head>')
  if (headEnd === -1) throw new Error('built index.html has no </head>')
  let head = html.slice(0, headEnd)
  const rest = html.slice(headEnd)
  for (const re of PAGE_META) head = head.replace(re, '')
  return head + rest
}

const shell = stripShellMeta(await readFile(join(dist, 'index.html'), 'utf8'))
const { render, renderWithCopy, routeCopy, pages, paths, notFoundPath, feed, studiosFeed, studiosConsoleRedirects, studiosConsoleTarget } =
  await import(
  join(root, 'dist-ssr', 'entry-server.js'),
)
const failures = []
const routeChunks = await loadRouteChunks(shell)

function page(path, route = path) {
  const { body, head } = extractHoistable(render(path))
  const preloads = (routeChunks.get(route) ?? []).map(
    (file) => `<link rel="modulepreload" crossorigin href="/${file}">`,
  )
  const html = shell
    .replace('</head>', `${[...preloads, ...head].join('\n    ')}\n  </head>`)
    .replace('<div id="root"></div>', `<div id="root">${body}</div>`)
  return { body, html }
}

const titles = new Map()
/** path → rendered markup, for the link check below. */
const bodies = new Map()
/** path → hash of what a reader sees, for the sitemap's <lastmod>. Indexable pages only. */
const contentHashes = new Map()

for (const { path, route } of pages) {
  const { body, html } = page(path, route)
  await checkCopy(path, route)

  const outDir = path === '/' ? dist : join(dist, path)
  await mkdir(outDir, { recursive: true })
  await writeFile(join(outDir, 'index.html'), html)

  // Every check below has a failure it was written for. A prerender that
  // silently emits an empty shell still produces a file, and "the file exists"
  // is exactly the assertion that would let it through.
  const headHtml = html.slice(0, html.indexOf('</head>'))
  const bodyHtml = html.slice(html.indexOf('</head>'))
  const titleMatch = headHtml.match(/<title>([\s\S]*?)<\/title>/i)

  if (!/<h1/i.test(body)) failures.push(`${path}: no <h1> in rendered markup`)
  if (!/<style>[\s\S]*?\S[\s\S]*?<\/style>/i.test(headHtml)) {
    failures.push(`${path}: no non-empty <style> — inlineCss output was lost`)
  }
  if (!titleMatch) failures.push(`${path}: no <title> in <head>`)
  if ((headHtml.match(/<title>/gi) || []).length > 1) {
    failures.push(`${path}: more than one <title> in <head>`)
  }
  if (/<title>/i.test(bodyHtml)) failures.push(`${path}: <title> left in <body>`)
  if (/<meta\s+property="og:/i.test(bodyHtml)) failures.push(`${path}: og: tags left in <body>`)
  if (!/<meta\s+property="og:url"/i.test(headHtml)) failures.push(`${path}: no og:url in <head>`)

  bodies.set(path, body)
  if (titleMatch) titles.set(path, titleMatch[1])
  if (!/<meta\s+name="robots"[^>]*noindex/i.test(headHtml)) {
    contentHashes.set(path, hashContent(headHtml, body))
  }
  console.log(`  ${path} → ${(html.length / 1024).toFixed(0)} KB · ${titleMatch?.[1] ?? '(no title)'}`)
}

// The homepage-metadata-everywhere bug is invisible per-page: each document is
// internally valid and only the comparison across pages reveals it.
const distinct = new Set(titles.values())
if (distinct.size !== titles.size) {
  const dupes = [...titles.entries()].filter(
    ([, t]) => [...titles.values()].filter((x) => x === t).length > 1,
  )
  failures.push(`duplicate <title> across routes: ${dupes.map(([p]) => p).join(', ')}`)
}

// Written before the link check: the changelogs link to them.
await mkdir(join(dist, 'changelog'), { recursive: true })
await writeFile(join(dist, 'changelog', 'feed.xml'), feed)
console.log('  changelog/feed.xml')
await mkdir(join(dist, 'studios', 'changelog'), { recursive: true })
await writeFile(join(dist, 'studios', 'changelog', 'feed.xml'), studiosFeed)
console.log('  studios/changelog/feed.xml')

await checkLinks(bodies)

// Vercel serves dist/404.html, with a 404 status, for any path it has no file for.
{
  routeChunks.set(notFoundPath, routeChunks.get('*'))
  const { body, html } = page(notFoundPath)
  await checkCopy(notFoundPath, '*')
  if (!/<h1/i.test(body)) failures.push('404: no <h1> in rendered markup')
  if (!/<meta\s+name="robots"[^>]*noindex/i.test(html)) failures.push('404: not noindex')
  await writeFile(join(dist, '404.html'), html)
  console.log('  (404) → 404.html')
}

await writeSitemap(contentHashes)
await checkConsoleRedirects()
// The manifest is a build input for this script, not something to publish.
await rm(join(dist, '.vite'), { recursive: true, force: true })

if (failures.length) {
  console.error(`\nprerender failed:\n${failures.map((f) => `  ✗ ${f}`).join('\n')}`)
  process.exit(1)
}
console.log(`\nprerendered ${paths.length} routes, ${distinct.size} distinct titles`)

/**
 * /studios/changelog/console/<version> redirects to the entry that carries that Console
 * release (middleware.ts). The Console's help page links to these addresses, so each must
 * arrive at a page this build wrote, a version without an entry must fall back to the
 * changelog, and none of them may be listed as a page: not in the sitemap, not in the feed.
 */
async function checkConsoleRedirects() {
  const prefix = '/studios/changelog/console'
  const expect = (path, want) => {
    const got = studiosConsoleTarget(path)
    if (got !== want) failures.push(`${path}: redirects to ${got}, expected ${want}`)
  }
  for (const [version, target] of Object.entries(studiosConsoleRedirects)) {
    expect(`${prefix}/${version}`, target)
    if (!bodies.has(target)) failures.push(`${prefix}/${version}: redirects to ${target}, which is not a page`)
  }
  expect(`${prefix}/0.4.0`, '/studios/changelog/2026-11-20')
  for (const none of ['/9.9.9', '/v0.4.0', '/0.4.0/extra', '/constructor', '/%zz', '/', '']) {
    expect(`${prefix}${none}`, '/studios/changelog')
  }
  if (!bodies.has('/studios/changelog')) failures.push('/studios/changelog: the fallback for a Console version is not a page')

  for (const path of paths) if (path.startsWith(prefix)) failures.push(`${path}: a redirect address was prerendered as a page`)
  for (const [file, text] of [
    ['sitemap.xml', await readFile(join(dist, 'sitemap.xml'), 'utf8')],
    ['studios/changelog/feed.xml', studiosFeed],
  ]) {
    if (text.includes(prefix)) failures.push(`${file}: lists a ${prefix} redirect address`)
  }
  console.log(`  ${Object.keys(studiosConsoleRedirects).length} Console versions redirect to their entries`)
}

/**
 * What a reader sees: the title, the description and the main content's text. Markup, class
 * names and asset hashes are left out, so a restyle or a rebuild does not count as a
 * change — only the words do. Images count through their alt text.
 */
function hashContent(headHtml, body) {
  const meta = [
    headHtml.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? '',
    headHtml.match(/<meta\s+name="description"\s+content="([^"]*)"/i)?.[1] ?? '',
  ]
  // Only the page's own content: the navbar and footer are on every page, and a new
  // footer link is not a reason for search engines to recrawl the whole site.
  const main = body.match(/<main[\s\S]*<\/main>/i)?.[0] ?? body
  const text = main
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<img[^>]*\balt="([^"]*)"[^>]*>/gi, ' $1 ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return createHash('sha256').update([...meta, text].join('\n')).digest('hex').slice(0, 16)
}

/**
 * Writes dist/sitemap.xml from the routes that were just rendered — every indexable one,
 * so a new route is listed without anyone remembering to.
 *
 * <lastmod> is the only field Google reads, and it reads it only while it stays honest.
 * A build date would bump every page on every deploy, so the date comes from
 * scripts/sitemap-lastmod.json, which records each page's content hash and the day that
 * hash first appeared. A page whose words changed gets today's date and the manifest is
 * rewritten — commit it with the change, or the next deploy reports the change again.
 */
async function writeSitemap(hashes) {
  const manifestPath = join(root, 'scripts', 'sitemap-lastmod.json')
  let manifest = {}
  try {
    manifest = JSON.parse(await readFile(manifestPath, 'utf8'))
  } catch {
    // First run: every page starts today.
  }

  const today = new Date().toISOString().slice(0, 10)
  const next = {}
  for (const [path, hash] of hashes) {
    const prev = manifest[path]
    next[path] = prev && prev.hash === hash ? prev : { hash, lastmod: today }
  }

  const changed = JSON.stringify(next) !== JSON.stringify(manifest)
  if (changed) {
    await writeFile(manifestPath, `${JSON.stringify(next, null, 2)}\n`)
    console.log('  sitemap-lastmod.json updated — commit it with this change')
  }

  const SITE = 'https://mirall.app'
  const urls = [...hashes.keys()].map(
    (path) =>
      `  <url>\n    <loc>${SITE}${path === '/' ? '/' : path}</loc>\n    <lastmod>${next[path].lastmod}</lastmod>\n  </url>`,
  )
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
  await writeFile(join(dist, 'sitemap.xml'), xml)
  console.log(`  sitemap.xml → ${urls.length} URLs`)
}

/**
 * path → the JS files that route needs beyond what the shell already loads.
 *
 * The client hydrates the prerendered page rather than rendering it again, and to do
 * that it must have the route's lazy chunk before its first render (src/main.tsx).
 * Without a preload the browser only discovers that chunk after the main bundle has run,
 * one full round trip late. With it, the chunk downloads alongside the main bundle.
 *
 * The route → source file mapping comes from the import() calls in src/routes.ts;
 * Vite's manifest maps each source file to its chunk and the chunks it imports.
 */
async function loadRouteChunks(shellHtml) {
  const manifest = JSON.parse(await readFile(join(dist, '.vite', 'manifest.json'), 'utf8'))
  const routesSrc = await readFile(join(root, 'src', 'routes.ts'), 'utf8')
  const already = new Set([...shellHtml.matchAll(/(?:src|href)="\/([^"]+\.js)"/g)].map((m) => m[1]))

  const chunks = new Map()
  const decl = /path:\s*'([^']+)',\s*load:\s*\(\)\s*=>\s*import\('\.\/([^']+)'\)/g
  for (const [, path, mod] of routesSrc.matchAll(decl)) {
    const key = Object.keys(manifest).find((k) => k === `src/${mod}.tsx` || k === `src/${mod}.ts`)
    if (!key) {
      failures.push(`${path}: no manifest entry for ./${mod} — route chunk cannot be preloaded`)
      continue
    }
    const files = []
    const visit = (k) => {
      const entry = manifest[k]
      if (!entry || files.includes(entry.file)) return
      if (!already.has(entry.file)) files.push(entry.file)
      for (const dep of entry.imports ?? []) visit(dep)
    }
    visit(key)
    // The parts of the copy the route declares load beside its module (src/lazyComponents.ts).
    for (const part of routeCopy[path] ?? []) {
      const entry = manifest[`virtual:copy/${part}`]
      if (!entry) failures.push(`${path}: no chunk for copy part "${part}"`)
      else if (!files.includes(entry.file)) files.push(entry.file)
    }
    chunks.set(path, files)
  }
  for (const path of [...new Set(pages.map((p) => p.route)), '*']) {
    if (!chunks.has(path)) failures.push(`${path}: not found in src/routes.ts — route chunk cannot be preloaded`)
  }
  return chunks
}

/**
 * The browser starts with the core copy and loads only the parts a route declares
 * (`copy` in src/routes.ts). Render the page that way and compare it with the full
 * render: if they differ, the route uses a string it does not load, and the browser
 * would show a raw key, or fail to hydrate, where the prerendered page had text.
 */
async function checkCopy(path, route) {
  const declared = routeCopy[route] ?? []
  let scoped
  try {
    scoped = await renderWithCopy(path, declared)
  } catch (err) {
    failures.push(`${path}: fails to render with only its declared copy [${declared}] — ${err.message}`)
    return
  }
  const full = render(path)
  if (scoped === full) return
  let i = 0
  while (i < full.length && full[i] === scoped[i]) i++
  const snip = (s) => s.slice(Math.max(0, i - 60), i + 60).replace(/\s+/g, ' ')
  failures.push(
    `${path}: renders differently with only its declared copy [${declared}] — add the missing part to its \`copy\` in src/routes.ts, or keep the key in the core (src/i18n/copyParts.ts)\n` +
      `      full:   …${snip(full)}…\n      scoped: …${snip(scoped)}…`,
  )
}

/**
 * Every link from one page of the site to another must arrive. A docs article's id is its
 * address, so renaming or merging one breaks every link to it, and none of them fails
 * visibly: a client-side navigation renders the not-found page, an anchor that matches
 * nothing just doesn't scroll. So: the path must be a page this build wrote, a file in
 * public/, or a redirect in vercel.json; and a #fragment must be an id on that page.
 */
async function checkLinks(bodies) {
  const vercel = JSON.parse(await readFile(join(root, 'vercel.json'), 'utf8'))
  const redirects = new Set((vercel.redirects ?? []).map((r) => r.source))
  const isFile = async (p) => {
    try {
      return (await stat(join(dist, p))).isFile()
    } catch {
      return false
    }
  }
  const unescape = (s) => s.replace(/&amp;/g, '&').replace(/&#x27;/g, "'")
  const broken = new Set()
  for (const [from, body] of bodies) {
    for (const [, raw] of body.matchAll(/<a\s[^>]*?href="(\/[^"]*)"/g)) {
      const href = unescape(raw)
      const [pathAndQuery, fragment] = href.split('#')
      const to = pathAndQuery.split('?')[0].replace(/(.)\/$/, '$1') || '/'
      if (bodies.has(to)) {
        if (fragment && !bodies.get(to).includes(`id="${fragment}"`)) broken.add(`${from} → ${href} (no id "${fragment}" there)`)
      } else if (!redirects.has(to) && !(await isFile(to))) {
        broken.add(`${from} → ${href} (no such page)`)
      }
    }
  }
  for (const b of broken) failures.push(`broken link: ${b}`)
  console.log(`  links checked across ${bodies.size} pages${broken.size ? `, ${broken.size} broken` : ''}`)
}
