#!/usr/bin/env node
// Checks the site's security claims against the code they describe.
//
// The register, .claude/security-claims.json, lists every security claim the site makes
// (the /security page, the homepage card and FAQ, the privacy explanation, the privacy
// policy, the Studios pages), the copy that states it, and evidence in the source: a string
// that must be there, one that must not be, or one that may appear only in named files.
//
// This catches drift, not truth. A passing check means the code a claim rests on has not
// moved; it does not re-prove the claim. That is what the review in the skill
// (skills/mirall-security-claims) is for, and why the report lists every commit to
// security-relevant paths since the claims were last verified.
//
//   node scripts/check-security-claims.mjs                 check against the newest release
//   node scripts/check-security-claims.mjs --app main      check against another app ref
//   node scripts/check-security-claims.mjs --no-fetch      skip `git fetch`
//   node scripts/check-security-claims.mjs --record        after a review: store the refs checked
//
// Reads the other repos with `git grep <ref>`, never by checking anything out, so it is safe
// to run while their working trees are in use. Exits 1 if any evidence or copy failed.
import { readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.resolve(fileURLToPath(import.meta.url), '..', '..')
const registerPath = path.join(root, '.claude/security-claims.json')
const register = JSON.parse(readFileSync(registerPath, 'utf8'))

const args = process.argv.slice(2)
const flag = (name) => args.includes(`--${name}`)
const option = (name) => {
  const i = args.indexOf(`--${name}`)
  return i >= 0 ? args[i + 1] : undefined
}

const git = (repo, ...a) => {
  try {
    return execFileSync('git', ['-C', repo, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
  } catch (err) {
    if (err.status === 1) return '' // git grep: no match
    throw err
  }
}

// --- Resolve the ref each repo is checked at -------------------------------------------------
const refs = {}
for (const [name, repo] of Object.entries(register.repos)) {
  if (!flag('no-fetch')) git(repo.path, 'fetch', '--quiet', '--tags', 'origin')
  let ref = option(name)
  if (!ref && repo.ref === 'newest-release-branch') {
    ref = git(repo.path, 'branch', '-r', '--list', 'origin/release/*', '--sort=-v:refname').split('\n')[0]?.trim()
  } else if (!ref && repo.ref === 'newest-tag') {
    ref = git(repo.path, 'tag', '-l', 'v*', '--sort=-v:refname').split('\n')[0]?.trim()
  }
  ref ||= repo.ref
  refs[name] = { ref, commit: git(repo.path, 'rev-parse', '--short=8', `${ref}^{commit}`) }
}

// --- Evidence --------------------------------------------------------------------------------
function grep(repo, ref, pattern, paths) {
  const out = git(register.repos[repo].path, 'grep', '-n', '-F', '-e', pattern, ref, '--', ...paths)
  return out ? out.split('\n').map((l) => l.slice(ref.length + 1)) : []
}

function checkEvidence(ev) {
  if (ev.manual) return { status: 'manual', detail: ev.manual }
  if (ev.github === 'private-vulnerability-reporting') {
    try {
      const out = execFileSync('gh', ['api', `repos/${ev.repo}/private-vulnerability-reporting`], { encoding: 'utf8' })
      return JSON.parse(out).enabled
        ? { status: 'ok', detail: `${ev.repo}: private vulnerability reporting is on` }
        : { status: 'fail', detail: `${ev.repo}: private vulnerability reporting is OFF` }
    } catch {
      return { status: 'fail', detail: `could not ask GitHub about ${ev.repo} (is gh logged in?)` }
    }
  }
  const ref = ev.ref ?? refs[ev.repo].ref
  const where = `${ev.repo}@${ev.ref ?? refs[ev.repo].ref}:${ev.path ?? '.'}`
  if (ev.has !== undefined) {
    const hits = grep(ev.repo, ref, ev.has, [ev.path])
    return hits.length
      ? { status: 'ok', detail: `${hits[0].slice(0, 110)}` }
      : { status: 'fail', detail: `${where} no longer contains ${JSON.stringify(ev.has)}` }
  }
  if (ev.lacks !== undefined) {
    const hits = grep(ev.repo, ref, ev.lacks, [ev.path])
    return hits.length
      ? { status: 'fail', detail: `${JSON.stringify(ev.lacks)} now appears: ${hits[0].slice(0, 110)}` }
      : { status: 'ok', detail: `${where} has no ${JSON.stringify(ev.lacks)}` }
  }
  if (ev.uses !== undefined) {
    const hits = grep(ev.repo, ref, ev.uses, [ev.path ?? '.'])
    const outside = hits.filter((h) => !ev.onlyIn.some((f) => h.startsWith(`${f}:`)))
    return outside.length
      ? { status: 'fail', detail: `${JSON.stringify(ev.uses)} is now used outside ${ev.onlyIn.join(', ')}: ${outside[0].slice(0, 110)}` }
      : { status: 'ok', detail: `${JSON.stringify(ev.uses)} only in ${ev.onlyIn.join(', ')}` }
  }
  return { status: 'fail', detail: `unknown evidence shape: ${JSON.stringify(ev)}` }
}

// --- Copy: the words that state each claim must still be on the site -------------------------
const copyFiles = register.copyFiles.map((f) => readFileSync(path.join(root, f), 'utf8'))
const onSite = (snippet) => copyFiles.some((text) => text.includes(snippet))

// --- Run -------------------------------------------------------------------------------------
const results = register.claims.map((claim) => ({
  claim,
  evidence: claim.evidence.map(checkEvidence),
  copy: claim.copy.map((snippet) => ({ snippet, ok: onSite(snippet) })),
}))

const failed = results.filter((r) => r.evidence.some((e) => e.status === 'fail') || r.copy.some((c) => !c.ok))
const manual = results.filter((r) => r.evidence.some((e) => e.status === 'manual'))

console.log('Checked at:')
for (const [name, r] of Object.entries(refs)) {
  const last = register.verified[name]
  console.log(`  ${name.padEnd(11)} ${r.ref} (${r.commit})   last verified: ${last ? `${last.ref} (${last.commit})` : 'never'}`)
}
console.log(`  register    last verified ${register.verified.date}\n`)

for (const { claim, evidence, copy } of results) {
  const bad = evidence.some((e) => e.status === 'fail') || copy.some((c) => !c.ok)
  const mark = bad ? '✗' : evidence.every((e) => e.status === 'manual') ? '?' : '✓'
  console.log(`${mark} ${claim.id.padEnd(28)} ${claim.kind.padEnd(10)} ${claim.claim}`)
  if (!bad && !flag('verbose')) continue
  for (const e of evidence) console.log(`    ${e.status.padEnd(6)} ${e.detail}`)
  for (const c of copy) if (!c.ok) console.log(`    copy   no longer on the site: ${JSON.stringify(c.snippet)}`)
}

// What changed in security-relevant code since the last verification. A passing check over
// these commits proves little: each one is a reason to re-read the claims it touches.
console.log('\nSecurity-relevant commits since the last verification:')
for (const [name, r] of Object.entries(refs)) {
  const last = register.verified[name]
  const watch = register.repos[name].watch
  if (!last || !watch?.length) continue
  const log = git(register.repos[name].path, 'log', '--oneline', '--no-merges', `${last.commit}..${r.commit}`, '--', ...watch)
  console.log(`  ${name}: ${log ? '' : 'none'}`)
  if (log) for (const line of log.split('\n')) console.log(`    ${line}`)
}

console.log(`\n${results.length} claims: ${failed.length} failed, ${manual.length} need a manual check each review.`)
if (manual.length && !flag('verbose')) console.log('Run with --verbose to list every manual check and the evidence behind each claim.')

if (flag('record')) {
  if (failed.length) {
    console.log('\nNot recorded: fix the failures first. --record marks the claims as verified at these refs.')
  } else {
    register.verified = { date: new Date().toISOString().slice(0, 10) }
    for (const [name, r] of Object.entries(refs)) register.verified[name] = r
    writeFileSync(registerPath, `${JSON.stringify(register, null, 2)}\n`)
    console.log(`\nRecorded: claims verified at ${Object.entries(refs).map(([n, r]) => `${n} ${r.ref}`).join(', ')}.`)
  }
}

process.exit(failed.length ? 1 : 0)
