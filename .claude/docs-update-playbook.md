# Documentation Update Playbook (Mirall website)

**Purpose.** When a new version of the Mirall desktop app ships, use this runbook to bring the website documentation up to date — re-home/extend the written content under the Diátaxis framework, refresh the changelog, and **re-capture every screenshot from the running app**.

Read this top to bottom once, then work the **Procedure** checklist. The **Screenshot Capture** section is the long one — it drives the real app.

> **Rewritten after v1.7.0.** The capture mechanics changed completely: screenshots are now driven through the app's own **frontend test harness** rather than hand-rolled `agent-desktop` CLI calls, and images are served through `vite-imagetools` rather than as fixed files in `public/`. If you find advice here that contradicts the app, trust the app and fix this file.

---

## 0. TL;DR / non-negotiables

- **Diátaxis**: every document is exactly one of *Tutorial · How-to · Reference · Explanation*. Never blend modes in one doc.
- **Content lives in `src/i18n/locales/en.json`** under the `docs` and `changelog` namespaces — structured data rendered by generic components. You almost never write JSX; you edit JSON.
- **Features get REMOVED, not just added.** This is the single biggest trap — see §3.1. A release that deletes a feature silently makes whole guides and explanation topics *describe UI that no longer exists*. Budget as much time for deletions as additions.
- **An article's `id` is its URL** (`/docs/guides/create-a-space`), and the desktop app deep-links to some of them. Renaming one breaks every link to it; merging or retiring one needs a `MOVED` entry (§2.5). The build fails on any broken link between pages of the site, but it cannot see the app's links: §2.5 lists the pinned set.
- **No version markers in the docs.** Never write "New in 1.6" / "now" / "previously". The docs describe how the app works *today*; the changelog is what records when things landed.
- **All screenshots are LIGHT mode**, captured from the **current build**, every release, with **real names and avatars**.
- **Re-shoot EVERY screenshot on every release — not just the new-feature ones.** Shared chrome (nav, buttons, status pills, badges, spacing, radii) changes between versions and silently makes *every* older screenshot wrong. **Never carry a screenshot over from a previous version.**
- **Capture through the rig** (`mirall-docs-rig`), which drives the app's frontend test harness for you. Do not write a throwaway capture script — this playbook used to tell you to, and that is exactly why the screenshots kept falling behind. §4.
- **The homepage rots too.** Audit `features` / `howItWorks` / `faq` / `hero` every release — §6. And **never ship a capability claim you haven't found in the app source**; the homepage is the easiest place to publish a lie, because nothing type-checks it.
- **agent-desktop**: the floor is the rig's (`mirall-docs-rig/docs/capture-rig.md` §1, enforced by `capture.mjs`), 0.9.0 at v1.16.0.
- **Feature branch off `origin/stage`**, PR into `stage` — that is the branch Vercel builds a preview for, so it is where the work is reviewed. Never push to `main` or `stage` directly. **`stage` is where the next release's docs wait**: they are prepared before the app ships and published by merging `stage` into `main` on release day (§3.10). *(Through v1.8.0 this said to branch from `main` and called `stage` stale; `stage` now leads `main`.)*
- **No mention of AI** anywhere in content, commits, or PRs. No `Co-Authored-By` trailer.
- Target a **perfect Lighthouse score** — see §4.7 for the exact image spec.

---

## 1. Repos, paths & prerequisites

| Thing | Path |
|---|---|
| **Website repo** (what you edit) | `/Users/oliver/Code/mirall/mirall-website` |
| **App repo** (changelog + source-of-truth labels + capture harness) | `/Users/oliver/Code/mirall/mirall-app` |
| **Changelog** (user-facing release notes) | `mirall-app/CHANGELOG.md` |
| **Brand assets** (app icon + wordmark) | `mirall-app/resources/brand/` — the site's `public/favicon.svg` and `public/logo.svg` are copies of these (§7) |
| **Capture rig** (what you actually run) | `/Users/oliver/Code/mirall/mirall-docs-rig` — read its `docs/capture-rig.md` first |
| **Capture harness** (what the rig drives) | `mirall-app/test/frontend/` (`instance.mjs`, `helpers.mjs`, `scenarios/`) |
| **Avatars for personas** | `/Users/oliver/Projects/Mirall/test-data/anon-avatars/` |
| **Pre-seeded persona stores** (alternative, see §4.2) | `/Users/oliver/Projects/Mirall/test-data/test-userstore/user{1..6}store` |
| **Legacy persona dirs** (older approach) | `/Users/oliver/Projects/Mirall/documentation/doc-data/doc-user{1..5}` |

**Prerequisites:**

```bash
agent-desktop version                 # the floor is in capture-rig.md §1
agent-desktop status                  # Accessibility + Screen Recording granted
cd /Users/oliver/Code/mirall/mirall-app && npm run build    # builds assets/dist (required before capture)
```

The app repo's `mirall-app` must be on the code that will ship and **up to date**. That is `release/<x.y>` once the minor has been cut from `main` at feature freeze, and `main` before then — `git fetch && git branch -r --list 'origin/release/*'`, then `git log HEAD..origin/<branch>`. After the cut, `main` keeps taking features that ship in the *next* minor, so documenting `main` then would describe UI the release does not have. A stale local tree will make you document the wrong thing (v1.7.0: a late commit renamed the partial-download suffix to `.mirall.part`, which the docs had as `.partial`).

---

## 2. The documentation model

### 2.1 Information architecture (routes)

```
/docs                  Hub — explains the 4 doc types + popular links
/docs/tutorials        Tutorials   (learning-oriented, guided, end-to-end)
/docs/guides           How-to guides (task-oriented, grouped: Spaces/Files/Folders/Storage/Account/App)
/docs/reference        Reference   (tables/lists: statuses, badges, shortcuts, settings, app menu, …)
/docs/explanation      Explanation (the "why": p2p, privacy & approval, sharing in place, mirroring, storage)
/docs/<section>/<id>   One page per article, for every section above
/changelog             Release notes (mirrored from mirall-app/CHANGELOG.md)
/changelog/<x-y-z>     One page per release (1.14.0 → 1-14-0); feed at /changelog/feed.xml
```

The Mirall for Studios docs (`/studios/documentation`, §9) have the same shape.

**Every article has its own page**, and the section page (`/docs/guides`) is an index: each
article's title and summary, grouped as the guides are. An article page gets its own title,
meta description, breadcrumb and, for guides and tutorials with steps, HowTo markup.
Old links of the form `/docs/guides#create-a-space` still work: the section page forwards them
to the article. That is permanent, because installed copies of the app keep sending them.

Source files:
- Routes: `src/routes.ts`. The article routes (`/docs/guides/:id`) carry `articles`, and the
  prerender writes one page per article in the copy.
- Article and index pages, both doc sets: `src/components/docs/DocPages.tsx`.
- Doc sets, article paths, summaries and `MOVED`: `src/components/docs/docSets.ts`.
- Shared shell + sidebar: `src/components/docs/DocsLayout.tsx`.
- Page components: `src/pages/docs/{Hub,Tutorials,Guides,Reference,Explanation}.tsx`, `src/pages/Changelog.tsx`.
- Generic renderers: `src/components/docs/blocks.tsx` (components) + `content.ts` (types + `stepsFromDoc`). **Keep `blocks.tsx` exporting components only** (`react-refresh/only-export-components` is enforced); put helpers/types in `content.ts`.
- **Screenshot source map: `src/components/docs/images.ts`** — see §2.4. New in v1.7.0.

### 2.2 Content model (`src/i18n/locales/en.json`)

All copy is data. Top-level relevant namespaces: `docs.*` and `changelog.*`.

**`en.json` is one file to edit but several to download.** At build time it is cut into a small core every page loads and one chunk per part — one per app docs section (`docsHub`, `docsTutorials`, `docsGuides`, `docsReference`, `docsExplanation`), then `changelog`, `support`, `privacy`, `impressum`, `studios`, `studiosDocs` — defined in `src/i18n/copyParts.ts`. A route names the parts it renders in `src/routes.ts` (`copy: ['docsGuides']`). Adding docs content needs none of this, as long as it stays inside its section: a string one docs page shows from another section's part is the case below. It matters when you add a **page** (declare its parts), or make a component on one page show a string from another page's part (keep that key in the core with `keep`). Get it wrong and the build says so: the prerender renders every route again with only the copy it declares and fails on any difference, naming the route.

- `docs.hub` → `{ label, heading, intro, cards[], popular[] }`
- `docs.tutorials` → `{ label, heading, intro, items: DocItem[] }`
- `docs.guides` → `{ label, heading, intro, groups: [{ id, title, docs: DocItem[] }] }`
- `docs.reference` → `{ label, heading, intro, sections: DocItem[] }`
- `docs.explanation` → `{ label, heading, intro, topics: DocItem[] }`
- `changelog` → `{ label, heading, intro, releases: [{ version, date, sections: [{ heading, items[] }] }] }`

**`DocItem`** = `{ id, title, description?, intro?, blocks?: Block[], list?, table?, image?, related?: [{label,to}] }`.
`id` becomes the article's URL, `/docs/<section>/<id>`: link to it as that, never as
`/docs/<section>#<id>` and never as a bare `#<id>` (articles no longer share a page).

**`description`** is the page's meta description and its line on the section index. Leave it
out when the `intro` already says what the article is in a sentence or two: the summary is
then taken from the intro, or else from the opening paragraph or first step, and cut at a
sentence end. Write one (under about 160 characters, saying what the reader can do or learn)
when there is no intro, or when the derived summary is cut off, ends on a colon, or is a bare
first step ("Click **Create Space**…"). Check every summary on the section index after editing.

**`Block`** discriminated union (rendered by `DocBlocks`):
```
{ type: "p",          text }
{ type: "subheading", text, id? }                 // `id` makes it a link target (#id)
{ type: "note",       text }                       // callout box
{ type: "bullets",    items: string[], icon?: "github" }  // `github` marks a list of repo links
{ type: "steps",      items: [{ title?, text }] }  // first steps block of a how-to → HowTo JSON-LD
{ type: "table",      columns: string[], rows: string[][] }
{ type: "image",      src, alt, width, height }
{ type: "code",       text, language? }            // copyable block, mono, no highlighting
```

**The file is hand-formatted** — a block on one line, table rows on one line each, list members one per line. Loading it and writing it back with a JSON library reflows thousands of lines; edit the text in place, or splice only the members you changed.

**Inline markup** inside any string: `**bold**`, `` `code` `` and `[label](href)` — that is the whole set. A bare `http` href opens in a new tab; anything else routes through React Router. There is **no italic**: a single `*` renders as a literal asterisk. And **do not wrap a link in `**`** — the bold alternative wins the match and the whole `[label](href)` prints raw; a link already renders bold, so it needs nothing. Escape JSON quotes as `\"`; prefer rephrasing over heavy escaping.

**Every article page renders every field**, in this order: `intro`, `blocks`, `table`, `list`,
top-level `image`, `related`. A table inside the flow of an article is a `table` **block**.
HowTo markup comes from the first `steps` block, on guides and tutorials only.

### 2.3 Diátaxis sorting rules

- **New end-to-end "learn it by doing" flow** → a Tutorial.
- **"How do I do X"** (one goal, steps) → a How-to guide, in the right group.
- **A new status / badge / shortcut / setting / menu** → a Reference table row or list item.
- **A new concept or trade-off (the "why")** → an Explanation topic.
- One feature often touches several modes (e.g. membership approval = a tutorial step + a how-to + a reference row + an explanation of the trade-off). Add to each; never cram the explanation into the how-to.
- **Re-home, don't duplicate.** If existing copy is in the wrong mode, move it.

### 2.4 Screenshots are imported assets, not public/ files (v1.7.0+)

Docs images live in **`src/assets/docs/<name>.webp`** and are resolved through **`src/components/docs/images.ts`**, which maps the stable key `/docs-<name>.webp` (what `en.json` references) to a `vite-imagetools` srcset. `DocImage` in `blocks.tsx` looks the key up and emits `srcset` + `sizes`.

**To add a new screenshot you must touch three places:**
1. Drop the file at `src/assets/docs/<name>.webp`.
2. Add an import + a `SRCSETS` entry in `images.ts` keyed `/docs-<name>.webp`.
3. Reference `/docs-<name>.webp` from `en.json` with `width`/`height` matching the file **exactly**.

Forget step 2 and the image silently falls back to a bare `src` that 404s (nothing is in `public/` any more).


### 2.5 Articles the desktop app links to (do not rename)

Mirall's empty states link straight to these articles, and the Help menu opens `/docs`.
The links are built from a typed union in the app (`src/renderer/shell/docs-links.js`),
so a typo *there* is a compile error, but nothing on this side can see a rename *here*.
The app sends them in the old form, `/docs/guides#create-a-space`, which the section page
forwards to `/docs/guides/create-a-space`. Installed copies keep sending that form for
years, so the forwarding and these ids are permanent. A renamed id lands the reader on
the section index, unscrolled, with no error anywhere.

| Route | `id` |
|---|---|
| `/docs/tutorials` | `send-your-first-files` |
| `/docs/guides` | `create-a-space` |
| `/docs/guides` | `join-a-space` |
| `/docs/guides` | `fix-a-stuck-join` |
| `/docs/guides` | `share-files` |
| `/docs/guides` | `share-a-folder` |
| `/docs/guides` | `run-your-own-relay` |
| `/docs/explanation` | `membership-approval` |
| `/docs/explanation` | `spaces-members-availability` |
| `/docs/guides` | `if-mirall-cant-open-your-data` |
| `/docs/guides` | `update-mirall` |
| `/docs/guides` | `see-all-transfers` |
| `/docs/guides` | `manage-a-transfer` |
| `/docs/guides` | `edit-a-folder` |
| `/docs/guides` | `mirror-a-folder-to-disk` |
| `/docs/guides` | `remove-a-member` |
| `/docs/explanation` | `backups` |
| `/docs/explanation` | `sharing-in-place` |
| `/docs/explanation` | `mirroring-read-only` |

The fault screens also link to `/support`.

**Merging or retiring any article** (pinned or not): make its old id a `subheading` with
that `id` in the article it moved to, add the old `<section>#<id>` → new `path#id` to
`MOVED` in `src/components/docs/docSets.ts`, and point the site's own links at the new
place. `MOVED` currently forwards seven ids (`change-language`, `theme-and-display-size`,
`unshare-a-file`, `verified-files`, and the three Studios status tables). Never reuse a
retired id for a different article.

To rename a pinned id, land the app change first (or in the same session): update the
anchor union and the matching locale label in `mirall-app`, whose
`test/unit/docs-links.test.js` fails if the declared set and the linked set diverge. Then
add the `MOVED` entry and update this table. Re-homing a doc between Diátaxis modes (§2.3)
changes its **route** too, so the same rule applies.

Verify a link end-to-end by loading the old form and confirming it arrives on the article;
a `200` proves nothing here.

---

## 3. Procedure (per release)

> For a **minor** release just proceed. For a **major** restructure, write a short proposal and check in with the user before authoring — they consistently ask for proposal-first on big changes.

### 3.1 Research the release — additions AND removals

1. Read `mirall-app/CHANGELOG.md` on the branch from §1 (top entry = the new version). **Docs are prepared ahead of the release**: the app's release-prep dates the version heading (`### 2026-10-12`) before the tag is pushed, and that dated entry is what you document. If the top entry still reads `### Unreleased`, the release is not settled yet — its scope can still change — so check with the user before documenting it. Either way the work lands on `stage` and reaches the live site only on release day (§3.10).
2. **Hunt for removals.** The changelog's *Changed* section is where features die, and it understates them. For every guide, reference row, and explanation topic already in the docs, ask *"does this still exist?"* Grep the app source for the UI you describe:
   ```bash
   cd ../mirall-app
   grep -rn "<the label you documented>" src/renderer --include=*.tsx
   grep -rn "discontinued\|deprecated\|migrate" src/shared src/main
   ```
   In v1.7.0 this caught three whole features the docs still described in detail (eager/on-demand sharing, per-space cache clearing, per-space reclaim) — a bigger job than the additions.
3. **Verify every UI label against the source**, not the changelog's paraphrase. The authoritative string table is `mirall-app/src/renderer/locales/en/common.json`; components reference it by key. Dialog titles, toggle labels, badge text, statuses, menu items, shortcut accelerators — all of it.
   - Shortcuts: `src/renderer/keyboard/known-commands.ts`
   - Statuses/badges: `src/renderer/model/status-badge.js`
   - App menu: `src/main/menu.js`
   - Feature flags (is it actually on by default?): `feature-flags.json`
4. **Beware orphaned i18n keys.** `common.json` keeps strings for removed UI. A key existing does **not** mean the UI does — grep the `.tsx` files for the key before documenting it.
5. Also **audit the marketing pages** (`features`, `howItWorks`, `faq`, `hero` in `en.json`) — see **§6**. They drift too, and nobody notices because the docs get all the attention. v1.7.0 left a feature card, both "how it works" steps, and two FAQ answers describing an invite flow that no longer existed.

### 3.2 Branch

```bash
cd /Users/oliver/Code/mirall/mirall-website
git checkout -b feat-docs-<version> origin/stage
```
Branch from **`origin/stage`**, PR into **`stage`** — Vercel previews `stage`, not feature branches. A worktree is fine but not required.

> **Verify the branch actually took** before committing — `git branch --show-current`. A `checkout -B` that silently doesn't stick will land your commit straight on `stage`.

### 3.3 Update written content

In `src/i18n/locales/en.json`: add/remove/re-home per §2.3 and §3.1. Keep prose tight, second person, present tense. `**bold**` for UI labels. **No version markers.**

### 3.4 Update the changelog

Mirror the new `CHANGELOG.md` entry into `changelog.releases[0]` (newest first), preserving the `Added/Security/Changed/Fixed` structure and the `**bold lead.**` style. Section headings render generically, so any heading works.

That one entry is all there is to do: the build gives the release its own page (`/changelog/1-15-0`), adds it to the sitemap and the Atom feed, and writes its meta description from the bold leads, as many as fit in 160 characters. So write each lead as the change in one sentence; it is what a search result shows. The `date` is the release day, as `YYYY-MM-DD`: the page, its structured data and the feed are dated from it. The per-OS download pages show the same entry as the latest version.

**Check the per-OS download pages** (`/download/mac`, `/download/windows`, `/download/linux`, copy in `downloadPages`). Each states facts a release can change; verify them on the release's tag:

| Fact | Where it comes from in the app |
|---|---|
| Minimum macOS | the Electron version in `package.json`: its `Electron.app/Contents/Info.plist` `LSMinimumSystemVersion` (13.0 for Electron 45) |
| Minimum Windows, architecture | `resources/win32/AppxManifest.xml`: `TargetDeviceFamily MinVersion`, `ProcessorArchitecture` |
| Builds per platform | the build matrix in `.github/workflows/build-electron.yml` |
| Signing | `forge.config.js` (macOS signing and notarization); the MSIX is signed after the build, outside CI (the workflow's closing summary says so); the Linux builds are unsigned |
| How updates install, per platform | `src/main/updater.js` and `src/main/install-kind.js` |
| No FUSE needed on Linux | `scripts/build/build-app-image.sh` (the extract-and-run runtime) |

The same facts are on `/security` and in the reference's **Platforms** row; change them together.

### 3.5 Capture screenshots — §4.

### 3.6 Wire images — §2.4, with **descriptive alt text** on every one.

### 3.7 Update the homepage — §6.

### 3.8 Verify — §5.

### 3.9 Hand off

Commit and push **only when asked**. Feature branch → PR into `stage`. No `Co-Authored-By`.

### 3.10 Release day

Once the app's `v<version>` tag is pushed and its build is out, publish by merging `stage` into `main` (a PR, never a direct push). Before merging, confirm nothing in the app changed after the docs were captured: `git -C ../mirall-app log <captured-sha>..v<version> --oneline -- src/` should be empty, or covered by a follow-up docs PR into `stage`. Until that merge, nothing on `stage` is live, so a release that slips needs no rollback.

---

## 4. Screenshot capture

**Use the rig: `/Users/oliver/Code/mirall/mirall-docs-rig`.** Read its `docs/capture-rig.md` before running anything — it is the detailed procedure, and this section is only the orientation.

```sh
cd ../mirall-docs-rig
npm install                                   # once
node scripts/capture.mjs                      # all scenes  → out/<timestamp>/*.png
node scripts/capture.mjs 01-solo              # one scene, for iteration
node scripts/process-shots.mjs out/<timestamp>   # → processed/*.webp + the exact dimensions
```

The rig owns the personas (names, avatars, seeded light-mode config), the scenes, the
determinism safeguards, and the PNG→webp step. It drives the app's own frontend test harness
(`mirall-app/test/frontend/`), which already solves window management, AX-tree flakiness,
cross-process refs, native pickers, and multi-peer setup.

> **Do not write a throwaway capture script.** Earlier versions of this playbook instructed
> exactly that — a standalone script in a scratch dir, deleted afterwards — and because
> nothing was ever committed, every release started from zero and the screenshots fell
> behind. The rig exists to make a release a re-run rather than a rebuild. If a shot is
> missing, add a scene to the rig and commit it.

New features usually need a new shot. Add it to whichever scene already has the right peers
staged rather than starting a new one — each app launch costs ~40s, so scene count, not shot
count, drives the run time. Some shots can only be taken from a particular peer or a
particular app state; the rig's §5 records the ones that bit.

Key harness API (what a scene calls):
- `new Instance({ name, bootstrap, slot, total })` — `name` becomes the display name at onboarding.
- `.launch({ onboard })`, `.onboard()`, `.focus()`, `.moveCursorAway()`, `.shot(label, dir)`
- `.click(sel)`, `.type(sel, text)`, `.press(combo)`, `.waitText(str, ms)`, `.has(sel)`, `.hasText(str)`, `.nodeValue(sel)`, `.back()`
- `.openAccount()`, `.gotoSettings(section)`, `.openInviteModal()`, `.openFolder(name)`, `.addFile(path)`, `.openAddFolderModal(dir)`, `.mirrorShare(dir)`, `.nativeChoosePath(path)`, `._confirmPreview(label, text)`
- `.quit()` — **use this, not `.kill()`** (`kill()` wipes the store).
- Selectors: `{ role, name, contains, last }`. `role` is optional and sometimes *must* be omitted (§4.6).

Read `test/frontend/scenarios/` for working examples of any flow — there is almost certainly one for what you need (`s54` approval, `s73` peer downloads, `s76` invite, `s103` folder tree).

Wrap each shot in a `try/catch` step so one failure doesn't cost the whole run, and print a summary at the end. A full 3-peer run takes ~15 minutes.

### 4.2 Personas: fresh identities + real avatars (recommended)

The docs need **realistic names and avatar photos**. Onboard fresh instances and upload an avatar to each:

- Names: **Michael, Sarah, Chris** (also Helen, Steve) — matching `test-data/anon-avatars/{michael.png,sarah.jpeg,chris.jpeg,helen.jpeg,steve.png}`.
- Space: **Project Fairlight**. Folder: **Production Footage**. (Consistent with the established docs look.)

```js
// Account → avatar button opens a native file chooser (a hidden <input type=file>,
// NOT an Electron dialog) and the app resizes the image itself — there is no crop step.
async function setAvatar(I, file) {
  await I.openAccount()
  await I.click({ name: 'Change profile picture' })
  await I.nativeChoosePath(path.join(AVATARS, file))
  await sleep(2500)                                   // FileReader + resize
  await I.click({ role: 'button', name: 'Save Changes' })
  await I.press('cmd+shift+h')
}
```

**Why not the pre-seeded stores?** `test-data/test-userstore/user*store` are full Electron `userData` dirs with real identities (Michael, Sarah, Helen, Steve, Chris) and could be booted with `--storage`. But each carries **spaces from earlier sessions whose peers aren't on the local testnet** — they render as stale, owner-offline clutter in every frame. Fresh onboarding + the same avatars gives the same realism with a clean slate, and removes the "never wipe a persona" hazard entirely. Reach for the prepared stores only if you specifically need pre-existing rich content, and **copy them first — never point the app at the originals.**

### 4.3 Light theme: seed it before launch

Don't click through Settings — the **welcome screen appears before Settings is reachable**, so the onboarding shot would come out dark. Seed the store's `config.json` before `launch()`:

```js
function seedLightTheme(I) {
  mkdirSync(I.store, { recursive: true })
  writeFileSync(path.join(I.store, 'config.json'),
    JSON.stringify({ version: 1, appearance: { theme: 'light', locale: null } }, null, 2))
}
```
The app follows the OS theme by default, and the dev machine is dark — so without this **every** shot comes out dark and unusable.

### 4.4 Window sizing (uniform aspect ratio)

`Instance` sizes windows via `tile(slot, total)`. On the 3008×1667 dev display, `total: 2` yields an identical **1200×1040** window for slots 0, 1 **and** 2 — so pass `total: 2` even with three peers and every shot shares one aspect ratio. Verify after processing: all files should report the same intrinsic size.

### 4.5 The capture set

Get the authoritative list from the content itself:
```bash
grep -o '/docs-[a-z-]*\.webp' src/i18n/locales/en.json | sort -u
```
Capture a fresh PNG for each. Afterwards, **delete any `src/assets/docs/*.webp` no longer referenced, and its `images.ts` entry.**

The set at v1.15.0 is **32 doc images plus `hero` and `support`**, all light mode, docs at
**1344×1165** and marketing at **1600×1387**. The rig's `docs/capture-rig.md` §3 is
authoritative for which scene produces which shot; the table below describes the core frames
but has not been extended for every shot added since v1.7.0.

| File | Shows | Captured from |
|---|---|---|
| `onboarding` | "Welcome to Mirall" (name + avatar) | owner, `launch({onboard:false})` |
| `invite-to-space` | Invite dialog — auto-approve + expiry | owner |
| `join-waiting` | "Waiting to be let in" + Cancel request | pending peer |
| `join-approval` | "<name> wants to join" banner + Approve/Deny | owner, 1 requester |
| `approval-review` | "Requests to join" batch modal | owner, 2 requesters |
| `space-view` | Space with loose files, drop zone, members | owner |
| `peer-downloads` | Downloader facepile expanded — per-person speed/ETA | owner, 2 peers downloading |
| `add-folder` | Add Folder dialog (path + share name) | owner |
| `space-folder` | Space with a "Shared by you" folder card | owner |
| `folder-browse` | Folder tree with per-folder stats + Expand all | browsing peer |
| `folder-mirror` | Mirror to Disk dialog | peer |
| `folder-mirrored` | Mirrored folder — "On your device" + verified shield | peer |
| `folder-people` | People tile — owner + everyone mirroring, with sync state | owner, 1 mirrorer |
| `folder-filter` | File list narrowed by the filter, with its "2 of 5" count | browsing peer |
| `edit-folder` | Edit Folder — rename, source folder display-only | owner |
| `edit-folder-mirror` | Edit Folder — name locked, mirror location changeable | peer |
| `sidebar-collapsible` | Sidebar with Space Storage collapsed | owner |
| `settings-storage` | Settings → Storage (App Storage breakdown) | owner |
| `account-security` | Account → Security (keychain status) | owner |

**Not capturable on macOS:** the Windows/Linux application menu (it lives in the macOS menu bar). The Reference "Application menu" entry stays a table.

### 4.6 Gotchas (all of these bit during v1.7.0)

| Symptom | Cause / fix |
|---|---|
| **Theme click finds no element** (`{role:'button', name:'Light'}`) | Segmented controls (Theme Mode, Display Size) are `aria-pressed` and carry **no button role** in the AX tree. Match on **name only**: `{ name: 'Light' }`. Confirm with `nodeValue({name:'Light'}) === '1'`. |
| **"Expand all" not found** in a folder | **Top-level folders are open by default**, so the toggle reads **"Collapse all"**. It's one button, not two. To get a good tree shot: click *Collapse all*, then re-open one folder — that shows the per-folder stat lines *and* file rows in one frame. |
| **Peer-download indicator never appears** | Two separate causes. (a) The big file is still **indexing on the owner**, so the peer has no Download button yet — poll `has({role:'button',name:'Download'})` until it appears. (b) The transfer **finished before you shot it** — use a ~900 MB file, and clear the small files off the peers first so the only remaining Download button is the big one. |
| Native picker can't reach the path | Source folders **must not** live under `/private/var` (where `os.tmpdir()` points) — macOS blocks the panel there. Use the harness `workDir()` (under `mirall-app/test/frontend/.work/`). |
| Snapshot empty / `WINDOW_NOT_FOUND` | Focus the window first; the harness re-resolves stale AX ids by pid. Always `focus()` + `moveCursorAway()` before a shot so no hover state leaks in. |
| Store gets wiped | You called `Instance.kill()`. Use `.quit()`. |
| A dead feature flag re-enables old UI | `Instance` defaults `flags: { eagerTransferMode: true }` — a **dead flag**; it no longer exists in the app source and changes nothing. Don't cargo-cult it into meaning the eager UI is back. Check `feature-flags.json` for what's real. |

### 4.7 Process PNGs → webp (the Lighthouse spec)

`node scripts/process-shots.mjs out/<timestamp>` does this. Run it from the rig — it has its
own `sharp`.

Raw captures are 2× window screenshots on a transparent canvas, with rounded corners **and
the macOS drop shadow baked into the alpha**. The processor crops that shadow off entirely
(`cropToWindow()`) and the website draws elevation in CSS instead.

- **The frames ship without a shadow.** Do not reinstate a baked one. It caused two defects
  that took until v1.9.0 to spot: `.trim()` cut while the shadow alpha was still ~11/255,
  leaving a 4% grey haze that ended in a hard rectangular edge; and cropping to the window's
  *bounding box* alone kept a dark blob in each corner, because the box corners lie outside
  the rounded arc where the shadow is densest. The rig's `docs/capture-rig.md` has the
  measurements and the fix (rounded-rect mask, inset 2px, radius measured not hardcoded).
- **Elevation is CSS**, in `DocImage` (`blocks.tsx`), `Hero.tsx` and `Support.tsx`:
  `drop-shadow(0 1px 1.5px rgba(16,24,40,0.12)) drop-shadow(0 5px 7px rgba(16,24,40,0.22))`.
  `drop-shadow` renders outside the element box so it cannot be clipped, and follows the alpha
  so the window's rounded corners stay right at any width. Tuning it needs no re-capture.
- **No `rounded-*` class on a docs image.** The asset carries the window's own corners in its
  alpha; `rounded-xl` (12px) clips harder than the real 5.6px radius and squares them off.
- **1344px** = exactly 2× the 672px (`max-w-2xl`) the docs render at. The old 1600px was oversized and is what risks Lighthouse's *"properly size images"*.
- Expect **~18–50 KB** each, ~700 KB for the set.
- **`width`/`height` in `en.json` must match the file exactly.** The `<img>` has `object-cover`; a mismatch crops the image and risks a CLS/aspect-ratio flag. `process-shots.mjs` prints the intrinsic size of every output — copy those numbers, don't hand-guess them. (v1.7.0 shipped several off-by-one values from the previous set; the hero and support declarations were wrong from v1.5.0 until v1.9.0.)
- Responsive variants (672/1008/1344) + `sizes` are generated by `vite-imagetools` via `images.ts` — a phone fetches a ~13 KB variant instead of the full 40 KB. Keep `loading="lazy"` and `decoding="async"`.

---

## 5. Verify

```bash
python3 -c "import json;json.load(open('src/i18n/locales/en.json'));print('en.json valid')"
npm run build          # tsc + vite must be clean
npx tsc --noEmit -p tsconfig.app.json
```

**Every referenced image resolves** (they're bundled now, so a missing one fails the build — but a missing `images.ts` entry does *not*, it silently 404s at runtime):
```bash
grep -o '/docs-[a-z-]*\.webp' src/i18n/locales/en.json | sort -u   # every one must appear in images.ts
```

**Every internal link resolves:** the build checks it. The prerender fails on any link between pages of the site whose path isn't a page it wrote (or a file, or a redirect) or whose `#fragment` isn't an id on that page. It can't see the desktop app's links (§2.5).

**In-page render check (gold standard):**
```bash
npx vite preview --port 4317
# full-page render, then crop the region you care about
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless --disable-gpu \
  --hide-scrollbars --window-size=1400,12000 --screenshot=/tmp/page.png \
  "http://localhost:4317/docs/guides"
node -e "require('sharp')('/tmp/page.png').extract({left:0,top:4700,width:1400,height:1800}).resize({width:1000}).toFile('/tmp/crop.png')"
pkill -f "vite preview --port 4317"
```
Confirm the images render, the chrome looks current, and the sidebar works. Spot-check a second page.

> **Don't drive the browser with agent-desktop.** Chrome doesn't expose its web content to the macOS AX tree unless assistive access is switched on for it, so `find` returns an empty tree and `press` / `mouse-wheel` never reach the page — you get the same above-the-fold screenshot every time and think the page didn't change. Old headless (`--headless`, not `--headless=new`) captures the **whole layout** in one PNG regardless of viewport, which is what makes the crop trick work. `--headless=new` only captures the viewport and does not honour a `#fragment` scroll.

**Lint baseline:** `npm run lint` reports **2 pre-existing errors** — `src/components/Navbar.tsx` (set-state-in-effect) and `src/components/Seo.tsx` (missing `react/no-danger` rule def). They are **not yours**; confirm they're identical on `stage` and don't chase them. Add **zero** new lint problems.

**Prerendered, then hydrated.** Every route's HTML carries its own `<title>`, meta and content (view-source shows them), and the client hydrates that markup instead of rendering it again. A hydration mismatch logs React error #418 in the console and the page re-renders from scratch, so check the console after changing anything that renders differently in the browser than at build time.

**`vite preview` serves the homepage HTML for every path** and lets the client render the route. That is fine for the visual check above, but it hides prerender problems: to see what Vercel serves, open `dist/<route>/index.html` itself, or serve `dist/` with a server that maps `/x` to `x/index.html` and unknown paths to `404.html`.

---

## 6. The homepage (feature grid & marketing copy)

The docs get all the attention; the homepage silently rots. Audit it **every release** — `features`, `howItWorks`, `faq`, `hero` in `en.json`. In v1.7.0 a single change (invite codes → invite links + approval) falsified a feature card, **both** how-it-works steps, and two FAQ answers.

### 6.1 Where it lives

A card is defined in **two places** — miss either and you get an orphan:

| | |
|---|---|
| **Layout** — key, icon, colours | `src/components/Features.tsx` (the `featureCards` array) |
| **Copy** — title + description | `src/i18n/locales/en.json` → `features.<key>.{title,description}` |

After removing a card, grep for the key **and** its icon import:
```bash
grep -rn "zeroInfra\|CloudSlash" src/     # must return nothing
```
An unused icon import is a lint error; a stale `features.*` key is dead weight nobody will ever find.

### 6.2 Grid mechanics

- The grid is `md:grid-cols-2 lg:grid-cols-3` → **keep the card count at 6**. It tiles cleanly at 1, 2 and 3 columns. Five or seven leaves a ragged last row.
- Cards stretch to the tallest in the row, so **one long description sets the row height**. Keep them within roughly a sentence of each other.
- Icon colours rotate **emerald → purple → blue** (`primary` / `tertiary` / `secondary` tokens), repeating down the grid. Preserve the rotation when you reorder — it's positional, not per-card.
- Icons come from `@phosphor-icons/react`. **Verify the export exists** before using it — a wrong guess is a build error:
  ```bash
  grep -qE "\bFolders\b" node_modules/@phosphor-icons/react/dist/index.d.ts && echo ✓
  ```
  **Alias any icon whose name shadows a JS global** — `Infinity as InfinityIcon`.

### 6.3 Editorial rules (learned the hard way)

- **Order the cards as the user's story, not a feature dump.** The current arc is: make a space → decide who's in it → put something in it → the transfer itself → how it travels → how it's protected. It closes on security, which is the strongest note.
- **Sell, don't defend.** A card that reassures about a non-issue wastes a slot. "You Choose What to Keep" ("nothing syncs without your say-so") was cut for exactly this — users already assume it.
- **One argument per card.** When "Zero Infrastructure" was removed, its no-cloud-bill claim moved into *Direct Device-to-Device* — and then collided with the new *No Limits, No Meter* card's "no per-GB bill". Two cards making the same point weakens both. Check for collisions after any reshuffle.
- **Don't restate the section subhead.** `features.description` already opens with *"No accounts. No uploads to someone else's server."* A card repeating "no accounts, no sign-ups" is redundant two inches below it.
- **Never claim a feature the app doesn't have** just because it sounds good in a list. There was never a "permissions dashboard" to not have.

### 6.4 Verify every claim against the app — especially security

Homepage copy is the easiest place to ship a lie, because nothing type-checks it. Two live examples:

> **Mirall does NOT encrypt your files at rest. Never imply it.**
> Files are served **in place from the originals**; downloads and mirrors land as ordinary files. Their protection against a stolen laptop is the user's **disk encryption**, not Mirall.
> What v1.7.0 *does* encrypt at rest is **Mirall's own records** — which spaces you're in, who's in them, and what you share — plus the **identity key**, which lives in the system keychain. That is the honest device-theft claim, and it's the one the card makes.

> **File size: there is no hard cap, and terabyte-scale files are explicitly supported.** Mirall engineered *for* them: `§4.11` (chunk-map paging) and `§4.12` (chunk-hashes wire paging) in `src/shared/transfer/backends/overlay/vendor/` exist specifically so multi-TB files stop hitting Hypercore's 15 MiB block cap and the Noise transport's 16 MiB frame cap. "Hundreds of gigabytes or even terabytes" is accurate.

**A cautionary tale about how to read that source, because it burned me.** Those two files discuss a "1.1 TB file" throwing `BAD_ARGUMENT` and a "1.25 TB file" dropping the connection — and I cited them as a *live ~1.1 TB ceiling* on the homepage. They are the opposite: they are **descriptions of upstream bugs that Mirall fixed**, and the TB figures are the illustrative file sizes that used to break. `PROVENANCE.md` is a changelog of divergences *from* upstream, so almost every limit it names is one that no longer applies.

> **Read a limit's tense before you quote it.** A number in a comment or a provenance note is as likely to be a fixed bug as a live constraint. Find the code that *enforces* it — a real cap is a guard that throws, not a paragraph that explains why one used to.

**`/security` is made of these claims.** `security` in `en.json` states ciphers, what each party sees, how updates and builds are signed, and the limits (removal does not replace a space's key, Linux unsigned, no audit yet). Re-check it against the release every time, like the homepage: a release that adds key rotation or an audit makes the page wrong in the other direction, as 1.15 did when owners became able to remove a member.

Before writing any capability claim, confirm it in `mirall-app/src/` (see §3.1). If you cannot find it in the source, it does not go on the homepage — and if you find it in a comment, confirm it's still true in the code.

---

## 7. Conventions & guardrails

- **Light mode only** for screenshots; **real names + avatars**; re-shot every release.
- **One Diátaxis mode per document**; re-home, don't duplicate.
- **No version markers** ("New in 1.6") anywhere in the docs.
- **Match the app exactly** — verify labels against `mirall-app/src/renderer` before writing them. This goes double for homepage claims (§6.4): no source, no claim.
- **Homepage feature grid stays at 6 cards**, ordered as a story, one argument each (§6).
- **No AI mentions** in content, commits, or PRs. No `Co-Authored-By`. Commit = `[type] Subject`, blank line, body.
- **No time estimates** in plans. Use complexity language.
- **Accessibility:** semantic headings in order, `alt` on every image, links with discernible text, tables with `<th scope>` (block components handle this). Don't regress it.
- **SEO/perf:** §4.7 image spec; each route keeps its `<Seo>` (breadcrumb; `HowTo` JSON-LD on guides with steps). `sitemap.xml` is generated by `scripts/prerender.mjs` from `routes.ts` (indexable routes only). Its `<lastmod>` comes from `scripts/sitemap-lastmod.json`, a per-page hash of the visible content: when a build reports *"sitemap-lastmod.json updated"*, commit that file with the change.
- **Brand assets are copies, not links.** `public/favicon.svg` is `mirall-app/resources/brand/mirall-icon.svg` with its viewBox tightened to the artwork; `public/logo.svg` is `mirall-logo.svg` with `width`/`height` stripped so CSS sizes it. Nothing syncs them. When the app's brand changes, re-copy both and run `node scripts/generate-favicons.mjs` — it rebuilds the PNGs and the `.ico` from the SVG, and those are committed. Check the whole set: the site once carried the new wordmark and og-image while the favicon still showed the old mark.
- **Share cards carry screenshots.** The link-preview images (`public/og-image.webp`, `public/og/*.webp`) each show an app screen from `src/assets/`. After re-shooting, run `node scripts/generate-og-image.mjs`, look at every card, and bump `OG_VERSION` in `src/lib/schema.ts` plus the two `?v=` tokens in `index.html`. Without the bump, Slack, X and co. keep showing the old card for weeks.
- **Never push to `main` or `stage`.** Feature branch → PR into `stage`. No commits/pushes unless asked this turn.
- **English-first.** Translations (DE/FR/ES/IT) are a separate, later effort.

---

## 8. Quick troubleshooting

| Symptom | Cause / fix |
|---|---|
| Harness aborts on version | agent-desktop below the rig's floor. `npm install -g agent-desktop@latest`. |
| Snapshot empty tree | Window not focused/painted, or a stale AX id → the harness re-resolves by pid; make sure you `focus()` first. |
| `role`-qualified selector finds nothing | It's an `aria-pressed` segment — drop the `role`, match by name (§4.6). |
| Native picker won't open the path | Source under `/private/var`/tmp → use `workDir()`. |
| Screenshots all dark | You didn't seed `config.json` before launch (§4.3). |
| Avatars are letter placeholders | `setAvatar()` didn't run or failed silently — check the step's catch output. |
| Persona store destroyed | You used `Instance.kill()` instead of `.quit()`. |
| `sharp` not found | Run `process-shots.mjs` from **inside the rig** (`npm install` there once). |
| Image 404s at runtime but build passed | Missing `images.ts` entry (§2.4). |
| Screenshots have a grey halo with a hard edge, or dark corners | A baked macOS shadow is back in the asset — `process-shots.mjs` must crop to the window (§4.7). |
| Docs describe a dialog that isn't in the app | You trusted the changelog / an orphaned i18n key instead of the components (§3.1). |
| A scene hangs on `waitText` and dies at its timeout | A heading the scene waited on was retired. Wait on what the app harness waits on (`openFolder()` settles on the People tile), not on a string you picked. |
| `{ role: 'button', name: 'More' }` finds nothing | The ActionMenu trigger carries `aria-haspopup`, so macOS exposes a **pop-up button**. Match on the name alone. |
| Feature grid has a ragged last row | Card count isn't 6 (§6.2). |
| Lint fails after removing a feature card | The icon import is now unused — drop it from `Features.tsx` (§6.1). |
| A card renders its raw i18n key | Copy exists in `Features.tsx` but not `en.json` (or vice versa) — both places, always (§6.1). |
| Icon import blows up the build | The Phosphor export doesn't exist, or it shadows a JS global (`Infinity`) and needs aliasing (§6.2). |
| Build fails on `react-refresh/only-export-components` | A `.tsx` exports a non-component — move helpers/types into a `.ts`. |

---

## 9. Mirall for Studios docs

A second documentation set, for studios running Mirall with the Mirall Console, lives at
`/studios/documentation` (hub + the same four Diátaxis pages). It documents the Console's
**production tag** only, never `/ops`, and what the Console changes on each computer — including
**Connect Mirall to your organization**, which is not in the app docs.

It is kept apart so either set can be updated and published on its own:

| | App docs | Studios docs |
|---|---|---|
| Copy | `en.json` → `docs.*` | `src/i18n/locales/studios-docs.en.json`, loaded as `studiosDocs.*` by `src/i18n/resources.ts` |
| Pages | `src/pages/docs/*` (section indexes, `Article.tsx`) | `src/pages/studios-docs/*` (same) |
| Screenshots | `src/assets/docs/`, `images.ts` | `src/assets/studios-docs/`, `studios-images.ts` (keys `/studios-docs-<name>.webp`) |
| Sidebar + header | `DocsLayout` defaults | `STUDIOS_DOCS_NAV` and `studiosDocsHeader()` in `components/docs/studios.ts` |

The source of truth is the console repo at its newest `v*` tag (`/Users/oliver/Code/mirall/mirall-console`),
not `main`. Screenshots come from the rig's console target (`node scripts/console-capture.mjs`, then
`node scripts/process-console-shots.mjs`; its `docs/console-rig.md` has the procedure), plus the app
rig's `04-managed` scene for the screens on a managed computer and its `05-studios` scene for the
`/studios` hero (`src/assets/studios/hero-space-*.webp`, also the homepage's Studios band). Those
app shots are re-shot with every app release, like the docs set; `check-docs.mjs` fails on one older
than the app docs' own. Close-ups of dialogs and drawers
keep their 2x capture size: `DocImage` shows every image at no more than half its width, and
`studios-images.ts` gives a close-up its own two widths and `sizes`.

### 9.1 What's new for studios (`/studios/changelog`)

The Studios changelog is the release notes for studio admins: what changed in the Console and in
how Mirall behaves on the computers it manages. It is separate from `/changelog`, which mirrors the
app's `CHANGELOG.md` for everyone. Each entry has its own page (`/studios/changelog/<id>`, the id is
the entry's date) and the feed is `/studios/changelog/feed.xml`; the build makes both from the copy.

- **Copy:** `src/i18n/locales/studios-changelog.en.json`, loaded as `studiosChangelog.*`; newest entry first.
- **Sources:** the Console's release note for each production tag (the Console keeps no changelog
  file; the notes are written for studios), and the Studios items of the app's `CHANGELOG.md`.
  Ops-only Console releases get no entry.
- **One entry per change a studio can use, dated the day it works end to end.** A Console feature
  that waits for a Mirall release is not published when the Console ships it: its entry waits on
  `stage` and goes live with that release's merge to `main` (§3.10), together with its docs.
- **Items** are `{ where: "console" | "app", text, tags, doc? }`. `tags` are the feature areas, which
  are also the Studios feature pages: `configuration`, `backup`, `activity-log`, `relay`,
  `audit-log`, `console`. Link `doc` to the Studios doc the change touches. Write each item with a
  bold lead that is the change in one sentence, as in the app changelog.
- **Versions:** `console` and `app` name the releases involved; `needs` is the Mirall version the
  computers need (`1.14`), shown as a chip and stated in the feed. Keep the reference
  *Mirall versions and the Console* in step with it.
- A change to what the Console receives from computers changes "What the Console sees" on
  `/studios`, `/security` and in the privacy policy: run the security-claims check the same day.

---

*Keep this file in sync with `src/components/docs/*`, `src/components/docs/images.ts`, `src/components/Features.tsx`, and the `docs` / `changelog` / `features` namespaces in `en.json`. If the content model, the capture mechanics, or the homepage grid change, update the relevant section here.*
