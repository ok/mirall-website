// The newsletter form's one call.
//
// The site is static, so the address goes to a public endpoint the Console exposes
// through its API gateway (POST /v1/newsletter-subscribe); nothing here holds a key.
// The Console hands the address to CleverReach, which sends the confirmation mail and
// keeps the list. The body is the Console's contract, copied verbatim into ./contracts
// (see its README): the form checks a request against that JSON Schema before sending,
// so an address the Console would refuse is caught here with a message that says so.
// Until VITE_NEWSLETTER_URL is set, the form says the request didn't go through
// instead of pretending it did.
//
// The answer never says whether an address was already on the list, so the form shows
// the same "check your inbox" for every accepted request.

import schema from './contracts/newsletter-subscribe-v1.schema.json' with { type: 'json' }

/**
 * The month of the consent wording the form shows (newsletter.consent) and of the
 * privacy policy section it points to. Change it whenever either changes.
 */
export const NEWSLETTER_CONSENT_VERSION = '2026-11'

export interface NewsletterRequest {
  email: string
  consentVersion: string
  /** Honeypot: a field people never see. Anything in it marks the request as automated. */
  website: string
}

interface Rule {
  type?: string
  maxLength?: number
  pattern?: string
}

const rules = schema.properties as Record<string, Rule>

function valid(rule: Rule, value: unknown): boolean {
  if (typeof value !== 'string') return false
  if (rule.maxLength !== undefined && value.length > rule.maxLength) return false
  return !rule.pattern || new RegExp(rule.pattern, 'u').test(value)
}

/**
 * The first field of `body` the Console would refuse, in the schema's order, or null
 * when it would take the request. An unknown field counts as refused.
 */
export function invalidField(body: Record<string, unknown>): string | null {
  for (const key of schema.required) if (!(key in body) || !valid(rules[key], body[key])) return key
  return Object.keys(body).find((key) => !(key in rules)) ?? null
}

export class NewsletterError extends Error {
  readonly status: number
  constructor(status: number) {
    super(`newsletter request failed: ${status}`)
    this.status = status
  }
}

export async function subscribe(request: NewsletterRequest): Promise<void> {
  const endpoint = import.meta.env.VITE_NEWSLETTER_URL as string | undefined
  if (!endpoint) throw new NewsletterError(0)
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    // The gateway passes the Referer on as part of the proof of consent. The site's
    // address is all that proof needs, so the page is never sent, whatever a browser's
    // default is.
    referrerPolicy: 'strict-origin',
    body: JSON.stringify(request),
  })
  if (!res.ok) throw new NewsletterError(res.status)
}
