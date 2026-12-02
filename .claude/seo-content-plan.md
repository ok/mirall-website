# SEO & content plan (mirall.app)

High-level plan from the December 2026 audit of the site's SEO, content quality, and
how it compares with similar products (MASV, Filemail, WeTransfer, Signiant, Resilio,
Blip, LocalSend, Syncthing, Send Anywhere). The phases are ordered by impact against
effort. Tick items off here as they land so the plan stays the record.

## Where we stand

**Strong already:** every route is prerendered to real HTML, with a unique title,
description and canonical URL; structured data forms one entity graph (`src/lib/schema.ts`);
the prerender step fails the build on empty pages or duplicate titles; one H1 per page;
alt text and dimensions on every image; open source (AGPL) is visible.

**The gaps, in one line each:**

1. **URL granularity.** Each docs category is one URL (`/docs/guides` holds 46 how-tos in
   ~13,500 words), so long-tail queries can only match an anchor on a page with a generic title.
2. **Positioning.** Headlines carry no search terms ("Move data directly", "Built different"),
   and there is no "why Mirall rather than X" story for the free app.
3. **Missing standard pages.** Peers have comparison pages, a security/trust page, pricing,
   use-case/industry pages, per-OS download pages and package-manager listings; we have none.
4. **Technical debt.** The client re-renders instead of hydrating, blanking every page but
   home while its chunk loads; all site copy ships in the main bundle; duplicate URL forms.
5. **Accuracy and trust.** A few claims overreach (size "no limits", "no central server",
   relay availability); Studios marketing contradicts the Studios docs ("No accounts",
   "lock everywhere" vs. Console sign-in and policy settings that are honoured, not enforced).

## Phase 1: quick wins

- [x] Remove the dead Terms of Service footer link (`href="#"`). Terms come with the paid
      Studios/Console service; the app itself is governed by the AGPL.
- [x] Fix the grammar in `cta.description`.
- [x] Remove the removed feature ("on-demand sharing") from the changelog meta description.
- [x] Trim overlong meta descriptions (Support, Relay, Studios, Explanation, Studios guides, home)
      to about 155 characters; retitle Relay; shorten the Studios docs hub title; drop
      "Diátaxis" jargon from the docs hub description.
- [x] Add the official social profiles (YouTube, Instagram, X) to `Organization.sameAs`.
- [x] Collapse duplicate URL forms: `trailingSlash: false` and `cleanUrls: true` in `vercel.json`.
- [x] A real, branded 404 page (`dist/404.html`, `noindex`) with links back into the site.
- [x] Generate `sitemap.xml` at build time from `routes.ts`, with `<lastmod>` taken from a
      committed content-hash manifest, and without `changefreq`/`priority`.
- [x] Soften overclaims: "No Limits" (file-count caps exist), "no central server",
      and make clear a relay is one you or someone you know runs.
- [x] "Is Mirall free?": free for personal and commercial use; Mirall for Studios is the paid offering.
- [x] `www.mirall.app` → `mirall.app` is a permanent 301, by a Cloudflare Redirect Rule
      ("Redirect from WWW to root"). Vercel's own `www` redirect (307) stays behind it as a
      fallback. `www` has no DNS record of its own; the proxied `*` wildcard covers it, so
      Cloudflare's "may not be proxying traffic" warning on the rule is a false alarm.

## Phase 2: engineering

- [x] Hydrate instead of re-rendering. `src/main.tsx` resolves the landing route's chunk
      and calls `hydrateRoot`; `scripts/prerender.mjs` `modulepreload`s that chunk, and leaves
      JSON-LD in the body where React hydrates it. Measured on slow 4G with a 4× slower CPU:
      every page but Home used to go blank for 300–430 ms and reached LCP at 5–6.7 s; now none
      goes blank, LCP is 1.6–2.3 s, there are no hydration errors, and the head carries one
      `<title>` instead of two. `#anchor` deep links still scroll.
- [x] Layout shift on `/download`: the detected-platform button (or, on a phone, the
      send-to-a-computer panel) was inserted above the list after load. Every variant now
      shares one reserved grid cell (`.dl-slot`) and the list is the same in every state.
      Measured on slow 4G: Android 0.211 → 0.000, iPhone 0.171 → 0.000, narrow desktop
      0.143 → 0.006, Mac/Windows/Linux 0.099 → 0.010. An unrecognised computer (ChromeOS)
      goes 0.008 → 0.061, still "good": its empty slot collapses once detection gives up.
- [x] Layout shift on `/studios` (desktop): the hero's glow (`.st-hero::before`) sat at
      `top: -20%`, a share of the hero's height, and the hero grows while its HTML streams
      in, so the glow moved at every step. It is now anchored with `clamp()` in `vw` that
      reproduces where it ended up. Slow 4G desktop: 0.18–0.24 → 0.015 (the score varied with
      how the HTML happened to arrive, which is why it looked like a regression); phones were
      already 0.
- [x] Split the copy so a page ships only its own strings. `en.json` stays one file; the build
      cuts it into a core and seven parts (`src/i18n/copyParts.ts`), each route declares its
      parts in `src/routes.ts`, and they are preloaded with it. The prerender renders every
      route again with only its declared copy and fails the build on any difference. JS loaded
      up front, gzipped: home 226 → 133 KB, Download 234 → 141 KB, Studios 236 → 143 KB,
      changelog 233 → 160 KB, docs 233 → 188 KB. The main bundle is 33 KB instead of 346 KB.
- [x] The app docs copy is one part per Diátaxis section (`copyParts.ts` takes dotted paths),
      so a docs page loads only its own section. JS up front, gzipped: hub 188 → 140 KB,
      tutorials → 142, explanation → 148, reference → 150, guides → 168. The Studios docs stay
      one part (12 KB gzipped in all). Per-article copy belongs with per-article URLs (Phase 3).
- [ ] Low priority: `/docs/reference` shifts 0.068 ("good") when its HTML arrives
      uncompressed and slowly, because its tables size their columns to the rows that have
      arrived so far. Served compressed, as Vercel does, it measures 0.000. Fixed column
      widths (`table-layout: fixed`) would remove it if field data ever shows it.
      Measuring note: a local test server must compress its responses like Vercel does
      (brotli). Uncompressed, the HTML arrives in many small pieces, which makes streaming
      shifts look far worse than real visitors see. The `/studios` numbers above were taken
      that way; compressed, `/studios` measured 0.000 both before and after its fix.
- [x] Per-page share cards. `scripts/generate-og-image.mjs` draws the default card
      (`og-image.webp`) and one each for Download, Docs and Studios (`public/og/`) from one
      layout; `ogImageFor()` in `src/lib/schema.ts` picks a page's card by its section.
      Re-run the script when screenshots are re-shot, then bump `OG_VERSION`.
- [x] One URL per release (`/changelog/1-14-0`, dots as hyphens so a static host reads the
      last segment as a folder, not a file), each with `TechArticle` markup dated the release
      day, and an Atom feed at `/changelog/feed.xml`, linked from every page's `<head>`.
      `/changelog` keeps every release in full and its `#v1.14.0` anchors.
- [ ] `dateModified` on the docs articles. The release pages carry their date; the articles
      have none to give yet (the sitemap's `<lastmod>` is the honest one).
- [x] Basic security headers (CSP, `X-Content-Type-Options`, `Referrer-Policy`,
      `X-Frame-Options`, `Permissions-Policy`) in `vercel.json`.
- [ ] Stop relying on FAQ/HowTo markup for rich results (Google no longer shows them); keep it
      only where it is harmless.

## Phase 3: content investments (the growth levers)

1. ~~**One URL per doc article**~~ Done: `/docs/<section>/<id>` and
   `/studios/documentation/<section>/<id>`, 106 articles, each with its own title, meta
   description, breadcrumb and (guides, tutorials) HowTo markup. Section pages are indexes.
   Old `#anchor` links, the app's included, are forwarded by the section page, so the app
   did not have to change first; switching it to the new URLs is an optional follow-up.
   Five fragment articles were merged into neighbours (playbook §2.5, `MOVED`). The build
   now fails on any broken internal link. Originally: redirect old anchors; land the
   app-side change first.
2. ~~**`/security` page:**~~ Done (`security` in `en.json`, linked from the footer and
   `security.txt`). Kept current per release through the playbook's §6.4 note. Originally: the protocol stack, threat model, what relays and servers can and
   cannot see, what is and is not encrypted at rest, and audit status. Every claim
   verified in the app source (playbook §6.4).
3. **Comparison pages,** written by hand (no programmatic templates on a young domain):
   WeTransfer, Dropbox, LocalSend, Syncthing, Resilio; MASV/Aspera/Signiant for Studios.
   Each is honest about the trade-off that both computers must be online.
4. Per-OS download pages done: `/download/mac`, `/download/windows`, `/download/linux`, each
   with the latest version (from the changelog, at build time), requirements, package,
   signing, how updates install, and install steps, verified on the v1.14.0 tag; `/download`
   summarises them per OS. Still to add (decided 2026-12-02 to do later): offer the `.deb`
   on the Linux page (it is built and uploaded, doesn't update itself, and needs download
   redirects in `vercel.json`), and SHA-256 checksums, once the app's release workflow
   publishes them. Still open below: the intent pages.
   **Intent landing pages:** "send files over 100 GB", "transfer files Mac ↔ Windows/Linux",
   "peer-to-peer file transfer"; per-OS download pages (`/download/mac`, …) with version,
   date, system requirements and signing/checksum notes.
5. **Pricing page** (even "free for individuals; Studios on request"), **About** page and a
   public contact address.
6. ~~**Reconcile Studios marketing with the Studios docs**~~ Done. "No accounts" became "No
   accounts on any computer": the people at the computers connect with an activation link,
   but administrators sign in to the Console. "Set it once, lock it everywhere" was checked
   and holds: every value a profile sets is locked in the app ("Set by <organization>").
   "Policy" (relay, backup folder) means not cryptographically enforced, not unlocked.
   Bundles are signed and sealed to each license key, as the copy says.
   The research for `/security` (item 2) turned up more overclaims, fixed alongside:
   - At rest: the profile (display name, avatar, folder-share names, approvals, invites) is
     stored unencrypted, as peers receive it. The homepage card, the FAQ, the privacy
     explanation and the privacy policy's "stored locally" section had implied otherwise.
   - On Linux without a keyring service, the identity key falls back to a fixed key.
   - Privacy policy 6.1/6.2: requests pass through Cloudflare, and the downloads Worker
     records platform, channel, country, client class and referrer host (no IP) for three
     months. It said "we keep nothing else". (Architecture open finding #1.)
   - A relay sees the key each end presents to it, not "the keys they present to each
     other" (open finding #2). "Mirall runs no relay of its own" became "for its users".
   Not fixable here: the Console labels relay mode "Always — hide addresses from peers",
   which no app code guarantees (open finding #33); the Studios docs quote that label.
7. **Distribution and proof:** AlternativeTo, Product Hunt, winget/Homebrew/Flathub,
   transfer-time calculator, customer stories from the Studios beta.
8. **Later:** individual troubleshooting pages from Support's symptom list; localize the
   site into the app's five languages with hreflang.

## Not worth doing (yet)

- Mass "X alternative" pages: risks Google's scaled-content-abuse policy.
- `llms.txt`: Google does not use it; cheap, but low value.
- `AggregateRating` markup without real, visible ratings.
