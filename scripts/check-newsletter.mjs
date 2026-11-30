// Holds the newsletter form to the Console's contract (src/lib/contracts):
// invalidField() agrees with every vector: accepted bodies pass, invalid ones fail.
// Automated bodies (the honeypot) are the Console's call and skipped.
// Imports the TypeScript module directly, so it needs Node's type stripping (22.18+).
import vectors from '../src/lib/contracts/newsletter-subscribe-v1.vectors.json' with { type: 'json' }
import { NEWSLETTER_CONSENT_VERSION, invalidField } from '../src/lib/newsletter.ts'

const failures = []
if (invalidField({ email: 'ada@example.com', consentVersion: NEWSLETTER_CONSENT_VERSION, website: '' })) {
  failures.push(`NEWSLETTER_CONSENT_VERSION ${NEWSLETTER_CONSENT_VERSION} is not a month`)
}

const asObject = (body) => (typeof body === 'object' && body !== null && !Array.isArray(body) ? body : null)
for (const { name, body } of vectors.bodies.accepted) {
  const field = invalidField(body)
  if (field) failures.push(`accepted "${name}" refused at ${field}`)
}
for (const { name, body } of vectors.bodies.invalid) {
  const object = asObject(body)
  if (object && !invalidField(object)) failures.push(`invalid "${name}" passed`)
}

const total = vectors.bodies.accepted.length + vectors.bodies.invalid.length
if (failures.length) {
  console.error(failures.join('\n'))
  process.exit(1)
}
console.log(`newsletter contract: ${total} vectors agree`)
