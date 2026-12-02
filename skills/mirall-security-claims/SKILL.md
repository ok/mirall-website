---
name: mirall-security-claims
description: >-
  Validate and update Mirall's public security claims against the code: the /security page, the
  homepage's encryption card and FAQ, the privacy explanation, the privacy policy and the Studios
  pages. Runs the claims register check against mirall-app, the Console and the download Worker,
  reviews what changed in security-relevant code since the last verification, and updates the
  copy and the register together. Use when asked to check, validate, audit, refresh or update the
  security claims or the security page, after a Mirall release or a security change lands, when a
  limitation (no member removal, no key rotation, unsigned Linux builds, no audit) is fixed, or
  for the regular security-claims review. Works from any Mirall repo.
---

# Mirall security claims

The site makes security claims in several places, and the app keeps changing underneath them.
Some claims are guarantees, some are limitations stated on purpose, and the limitations are
expected to go away one by one. This skill keeps the words and the code in step, in both
directions: a claim the code no longer backs comes off the site, and a limitation the code has
fixed stops being published.

| Piece | Path (in `/Users/oliver/Code/mirall/mirall-website`) | What it is |
|---|---|---|
| Register | `.claude/security-claims.json` | every claim, its `kind`, the `copy` that states it, its `evidence`, and what would retire it (`improves`) |
| Check | `scripts/check-security-claims.mjs` | runs the evidence at the target refs, confirms the copy is still on the site, lists security commits since the last verification |
| Page | `security` in `src/i18n/locales/en.json` | `/security` |
| Rules | `.claude/docs-update-playbook.md` §6.4, §2.2 | no claim without source; how the copy is edited |

**A passing check is not a verified claim.** Evidence strings detect drift: the code a claim
rests on moved or vanished. They do not re-prove behaviour. Verifying is reading the code, and
that is most of this skill.

## Checkpoints: stop and ask the user

1. **Audit status.** Every review, ask whether there has been an independent audit or penetration
   test since the last one (`no-audit`). Never infer it.
2. **Before publishing a new limitation, or removing one.** Say what changed in the code, with the
   commit, and show the new wording. Limitations are the frankest lines on the site.
3. **Before any commit, push or PR.** Commit only when asked in the current turn.

Between checkpoints, proceed without asking.

## 1. Pin the target

What the site describes is what users run, or what is about to ship:

- **App:** the newest `origin/release/x.y` (the script's default). For docs prepared ahead of a
  release, that is the release branch once it is cut; before the cut, pass `--app origin/main`
  and say so. Read the app's `AGENTS.md` evidence rules: cite `file:line @ commit`.
- **Console:** its newest `v*` tag (default). **Worker:** `mirall-cloudflare` `origin/main`.

Work in the website on a branch from `origin/stage`. Never check out a branch in the other
repos: read them with `git show <ref>:<path>` and `git grep <ref>`; quote refs as `"${R}:path"`,
since zsh treats `$R:s…` as a modifier.

## 2. Run the check

```sh
cd /Users/oliver/Code/mirall/mirall-website
node scripts/check-security-claims.mjs            # add --verbose for every evidence line
```

It prints one line per claim (`✓` evidence holds, `✗` evidence or copy failed, `?` manual only),
then **the security-relevant commits since the last verification** per repo (the `watch` paths
in the register). Both lists are the work queue.

## 3. Work the failures

For each `✗`, read the code at the cited path and decide which of these it is:

- **The code moved, the behaviour didn't** (rename, refactor, file split). Find where it lives
  now and update the `evidence` entry. The copy stays.
- **The behaviour changed.** The claim is now wrong. Rewrite every sentence listed in its `copy`
  (they sit on several pages: grep `en.json` and `studios-docs.en.json` for each snippet), then
  update the claim, its `copy` snippets and its `evidence`.
- **A limitation was fixed** (its `improves` describes the change). Checkpoint 2, then remove the
  limit from the page, describe the new behaviour as a guarantee with fresh evidence, and say
  whether anything carries over (a former member keeping an old key, say).
- **Copy no longer on the site.** Someone reworded a page. If the claim still stands, point the
  snippet at the new wording; if the claim was dropped, drop it from the register too.

## 4. Review what changed

A green check over a busy diff proves little. For every commit the check lists:

1. Read the commit (`git -C <repo> show --stat <sha>`, then the files that matter).
2. Name the claims it touches, by `section` and `id`, and re-read their code.
3. Look for **new capabilities** the site doesn't claim yet, and new limitations it should state.
   The app's `CHANGELOG.md` (its **Security** and **Changed** sections) is the quickest index,
   but verify in the code, never from the changelog's paraphrase.

Then go through every `manual` evidence item (`--verbose` lists them). Each says what to look at.

**Library-level claims** (Noise IK, XChaCha20-Poly1305, blind relay, update signatures) rest on
`hyperdht`, `@hyperswarm/secret-stream`, `blind-relay` and `pear-runtime`. When the app's
`package.json` bumps any of them, read the new version's handshake, cipher or verify step in
`node_modules` (matching the lockfile) before keeping the names on the page.

## 5. Full review, regularly

Every few releases, or when the user asks for a deep check, re-derive the page from the code
instead of from the register: give a read-only research agent the brief below, then verify its
key findings yourself. The first version of this page came from exactly that, and it found four
overclaims that the register could not have caught because no one had written them down as
claims yet.

> Write a source-backed fact sheet for Mirall's public security page. Do not modify any repo.
> Sources: mirall-app at `<release ref>` (read with git show/grep, no checkout), mirall-console
> at `<tag>`, mirall-architecture (check its "verified against" date). Cover: protocol stack and
> transport encryption; identity, invites and admission; relays and what they see; every server
> Mirall operates and what it learns; telemetry; data at rest (what is and isn't encrypted);
> integrity checks; updates and build signing; activity log and backups; managed computers;
> audits and disclosure; limitations to state honestly. Cite file:line for each fact, mark it
> `[enforced in code]` or `[doc/comment only]`. Comments and PROVENANCE notes often describe
> upstream bugs Mirall has fixed: find the enforcing code before calling anything true.

Compare the fact sheet with the page and the register, and add a register entry for every
claim the page makes that has none. **Every sentence on `/security` that asserts something about
the app has a register entry.**

## 6. Edit, check, record

1. Edit the copy per the playbook: `en.json` is hand-formatted (edit in place), inline markup
   is `**bold**`, `` `code` ``, `[label](href)` only, never a link inside `**`, no version
   markers. On `/security`, use paragraphs with a bold lead, not `bullets` blocks: those draw a
   check mark, which reads as a feature next to a limitation.
2. Update the register: `claim`, `copy`, `evidence`, `kind`, `improves`. Prefer evidence that
   would break if the behaviour changed (`"children({ locked: true"`) over a word that merely
   appears in the file (`"member"`).
3. `npm run build` (must be clean; commit `scripts/sitemap-lastmod.json` if it changes) and
   `npm run lint` (the two baseline errors only).
4. Run the check again. When it passes and the review is done, record the refs you verified:

   ```sh
   node scripts/check-security-claims.mjs --record
   ```

   That writes the commits into `verified`, so the next run lists only what changed since.
5. Hand-off (checkpoint 3): PR into `stage`, listing each changed claim with its evidence
   (`file:line @ commit`). Website rules: no `Co-Authored-By`, no mention of AI.

## Problems that belong elsewhere

A mismatch the website can't fix, such as an app or Console label that promises more than the
code does (`relay-always-label`), stays in the register as `disputed`. Record it in
`mirall-architecture/overview/07-open-findings.md` if it isn't there, and tell the user, naming
the repo that has to change.
