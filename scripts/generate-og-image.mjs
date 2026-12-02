// Regenerates the per-page share cards in public/og/: the 1200x630 image that Slack,
// WhatsApp, iMessage, X, LinkedIn and every other unfurler shows when someone shares a
// mirall.app link. src/lib/schema.ts (ogImageFor) decides which page gets which card.
//
// `home` is the default card, public/og-image.webp, used by every page without its own.
// All cards share one layout (wordmark, headline, a short line under it, the app on the
// right) so a shared link to any page looks like the same brand. The Studios card is the
// dark version, as the Studios pages are. Each card shows a different screen of the app,
// so two shared links side by side don't look like the same card.
//
// It exists as a script because a hand-made card rots invisibly: nobody sees it while
// working on the site, only in someone else's chat window. Re-run it whenever a card's
// screenshot is re-shot (every release) or its headline changes:
//
//   node scripts/generate-og-image.mjs [card ...]
//
// Rendered through headless Chrome rather than composed in sharp, because the headline is
// set in the site's own variable fonts and no SVG text renderer available here loads them
// reliably. The output is committed; a build never runs any of this. CHROME overrides the
// browser binary.
import { readFile, writeFile, unlink, mkdtemp, mkdir } from 'node:fs/promises'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { tmpdir } from 'node:os'
import path from 'node:path'
import sharp from 'sharp'

const run = promisify(execFile)
const root = path.resolve(fileURLToPath(import.meta.url), '..', '..')
const from = (p) => path.join(root, p)

const WIDTH = 1200
const HEIGHT = 630
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

// Taken from public/og-image.webp (light) and src/styles/studios.css (dark).
const THEMES = {
  light: {
    logo: 'public/logo.svg',
    ink: '#000000',
    sub: '#000000',
    // Warm off-white, deepening towards the top right where the screenshot sits.
    background: 'radial-gradient(120% 140% at 0% 100%, #fbf9f5 0%, #f6f3eb 45%, #e8e3cc 100%)',
    shadow: 'drop-shadow(0 2px 3px rgba(40, 32, 16, 0.10)) drop-shadow(0 18px 34px rgba(40, 32, 16, 0.22))',
  },
  dark: {
    logo: 'public/logo-invers.svg',
    ink: '#fce8d2', // --st-cream
    sub: '#8f939c', // --st-muted
    // --st-ink-0 with the hero's warm glow from the top.
    background: 'radial-gradient(90% 80% at 70% -10%, rgba(253, 156, 66, 0.16), transparent 60%), #090b0f',
    shadow: 'drop-shadow(0 2px 3px rgba(0, 0, 0, 0.5)) drop-shadow(0 24px 48px rgba(0, 0, 0, 0.55))',
  },
}

const en = JSON.parse(await readFile(from('src/i18n/locales/en.json'), 'utf8'))

// Headlines come from the page's own copy where the page has a short one, so a card
// cannot quote a heading its page has stopped using.
const CARDS = {
  home: {
    theme: 'light',
    out: 'public/og-image.webp',
    headline: ['Secure large file', 'transfer via P2P'],
    sub: 'No cloud. No middleman.',
    shot: 'src/assets/hero-screenshot.webp',
  },
  download: {
    theme: 'light',
    headline: [en.download.title],
    sub: 'Free for Mac, Windows, Linux.',
    shot: 'src/assets/docs/folder-mirrored.webp',
  },
  docs: {
    theme: 'light',
    headline: ['Mirall docs'],
    sub: 'Tutorials, guides and reference.',
    shot: 'src/assets/docs/transfers.webp',
  },
  studios: {
    theme: 'dark',
    headline: [en.studios.hero.title, en.studios.hero.titleLine2],
    sub: en.studios.hero.eyebrow,
    shot: 'src/assets/studios/hero-space-desktop.webp',
    // Its headline is three lines where the others are one or two.
    headlineSize: 50,
  },
}

const dataUri = async (file, mime) => `data:${mime};base64,${(await readFile(from(file))).toString('base64')}`
const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')

const fonts = {
  jakarta: await dataUri('node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2', 'font/woff2'),
}

async function html(card) {
  const theme = THEMES[card.theme]
  const logo = await dataUri(theme.logo, 'image/svg+xml')
  const shot = await dataUri(card.shot, 'image/webp')
  return `<!doctype html>
<meta charset="utf-8">
<style>
  @font-face { font-family: 'Jakarta'; src: url('${fonts.jakarta}') format('woff2-variations'); font-weight: 200 800; }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body { width: ${WIDTH}px; height: ${HEIGHT}px; overflow: hidden; }
  body { background: ${theme.background}; font-family: 'Jakarta', sans-serif; -webkit-font-smoothing: antialiased; }
  .card { display: flex; align-items: center; height: 100%; padding-left: 65px; }
  .copy { width: 520px; flex: none; }
  .logo { display: block; height: 137px; width: auto; margin-bottom: 62px; }
  h1 { font-weight: 700; font-size: ${card.headlineSize ?? 60}px; line-height: 1.12; letter-spacing: -0.035em; color: ${theme.ink}; }
  .sub { margin-top: 62px; font-weight: 700; font-size: 34px; letter-spacing: -0.03em; color: ${theme.sub}; }
  /* Bleeds off the right edge, as on the hand-made card's frame of reference: the app is
     context, the words are the message. */
  .shot { position: absolute; left: 613px; top: 50%; transform: translateY(-50%); width: 513px; }
  .shot img { display: block; width: 100%; height: auto; border-radius: 8px; filter: ${theme.shadow}; }
</style>
<div class="card">
  <div class="copy">
    <img class="logo" src="${logo}" alt="">
    <h1>${card.headline.map(escape).join('<br>')}</h1>
    <p class="sub">${escape(card.sub)}</p>
  </div>
  <div class="shot"><img src="${shot}" alt=""></div>
</div>
`
}

const names = process.argv.slice(2).filter((a) => !a.startsWith('-'))
for (const name of names.length ? names : Object.keys(CARDS)) {
  const card = CARDS[name]
  if (!card) throw new Error(`unknown card "${name}"; known: ${Object.keys(CARDS).join(', ')}`)

  const work = await mkdtemp(path.join(tmpdir(), 'mirall-og-'))
  const htmlPath = path.join(work, 'card.html')
  const pngPath = path.join(work, 'card.png')
  await writeFile(htmlPath, await html(card))

  // --headless (old) captures the fixed window, which is exactly the canvas here.
  // --hide-scrollbars stops Chrome reserving a gutter and pushing the card off-centre.
  await run(CHROME, [
    '--headless',
    '--disable-gpu',
    '--hide-scrollbars',
    '--force-device-scale-factor=2',
    `--window-size=${WIDTH},${HEIGHT}`,
    `--screenshot=${pngPath}`,
    pathToFileURL(htmlPath).href,
  ]).catch((err) => {
    throw new Error(`Chrome failed (set CHROME= to override the binary): ${err.message}`)
  })

  // Rendered at 2x for crisp text, then sized down to the 1200x630 the meta tags declare:
  // unfurlers don't treat a 2x file as retina, and some refuse one whose size disagrees.
  await mkdir(from('public/og'), { recursive: true })
  const out = from(card.out ?? `public/og/${name}.webp`)
  await sharp(pngPath).resize(WIDTH, HEIGHT).webp({ quality: 90 }).toFile(out)
  await unlink(pngPath)
  console.log(`wrote ${path.relative(root, out)} (${(await readFile(out)).length} bytes)`)
}
console.log('Next: bump OG_VERSION in src/lib/schema.ts (and the ?v= on og-image.webp in index.html).')
console.log('Unfurlers cache by full URL for weeks: a same-URL replacement is invisible.')
