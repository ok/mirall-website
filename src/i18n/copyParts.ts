/**
 * How the site's copy is split between what every page loads and what only some do.
 *
 * en.json stays the one file the copy is written in. At build time it is cut into a
 * small core, which ships in the main bundle, and one chunk per part below, which a
 * route loads only if it says so (`copy` in src/routes.ts). Most of the copy is the
 * docs and the changelog, and a page that shows neither should not download them.
 *
 * Each part takes everything under `path` (a dotted path reaches into a namespace), except
 * the keys in `keep`, which stay in the core because pages outside the part use them too:
 * the navbar shows `support.title`, and the home page's Studios teaser `studios.hero`.
 * Whatever no part takes stays in the core, such as `docs.title` and the docs sidebar's
 * `docs.nav`.
 *
 * The app docs are cut one part per Diátaxis section, so a docs page loads only the
 * section it shows. The Studios docs are small enough to stay one part.
 *
 * Getting this wrong cannot ship silently. scripts/prerender.mjs renders every route a
 * second time with only the core and the parts that route declares, and fails the build
 * if the page comes out any different.
 */
export const COPY_PARTS = {
  docsHub: { path: 'docs.hub' },
  docsTutorials: { path: 'docs.tutorials' },
  docsGuides: { path: 'docs.guides' },
  docsReference: { path: 'docs.reference' },
  docsExplanation: { path: 'docs.explanation' },
  changelog: { path: 'changelog' },
  downloadPages: { path: 'downloadPages' },
  support: { path: 'support', keep: ['title'] },
  contact: { path: 'contact' },
  privacy: { path: 'privacy' },
  impressum: { path: 'impressum' },
  security: { path: 'security' },
  studios: { path: 'studios', keep: ['hero', 'nav'] },
  studiosDocs: { path: 'studiosDocs' },
  studiosChangelog: { path: 'studiosChangelog' },
} as const satisfies Record<string, { path: string; keep?: readonly string[] }>

export type CopyPart = keyof typeof COPY_PARTS

type Copy = Record<string, unknown>

/** Cuts the full copy into the core and one subtree per part; nothing is lost or duplicated. */
export function splitCopy(all: Copy): { core: Copy; parts: Record<CopyPart, Copy> } {
  const core: Copy = { ...all }
  const parts = {} as Record<CopyPart, Copy>

  for (const [name, def] of Object.entries(COPY_PARTS) as [CopyPart, { path: string; keep?: readonly string[] }][]) {
    const keys = def.path.split('.')
    const last = keys.pop()!

    // Walk to the subtree's parent in the core, copying each level on the way so the
    // full copy passed in is never changed, and build the part's own nesting alongside.
    let parent = core
    const part: Copy = {}
    let partParent = part
    for (const key of keys) {
      const next = parent[key]
      if (!next || typeof next !== 'object') {
        throw new Error(`copy part "${name}": en.json has no object at "${def.path}"`)
      }
      parent = parent[key] = { ...(next as Copy) }
      partParent = partParent[key] = {}
    }

    const subtree = parent[last]
    if (!subtree || typeof subtree !== 'object') {
      throw new Error(`copy part "${name}": en.json has no object at "${def.path}"`)
    }
    const keep = new Set(def.keep ?? [])
    const moved: Copy = {}
    const kept: Copy = {}
    for (const [key, value] of Object.entries(subtree as Copy)) {
      if (keep.has(key)) kept[key] = value
      else moved[key] = value
    }
    for (const key of keep) {
      if (!(key in kept)) throw new Error(`copy part "${name}": "${def.path}.${key}" is kept but does not exist`)
    }
    partParent[last] = moved
    parts[name] = part
    if (Object.keys(kept).length) parent[last] = kept
    else delete parent[last]
  }
  return { core, parts }
}
