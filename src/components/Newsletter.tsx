import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { useLocation } from 'react-router-dom'
import { Check, EnvelopeSimple } from '@phosphor-icons/react'
import { NEWSLETTER_CONSENT_VERSION, NewsletterError, invalidField, subscribe, type NewsletterRequest } from '../lib/newsletter'

type Status = { kind: 'idle' } | { kind: 'sending' } | { kind: 'error'; message: string; field: boolean } | { kind: 'done'; email: string }

// Boundaries are tonal, never a 1px border (.claude/design-system.md): the band sits one
// step off the page, the card one step off the band.
const TONES = {
  light: {
    band: 'bg-surface-container-low',
    eyebrow: 'text-primary',
    title: 'text-on-surface',
    text: 'text-on-surface-variant',
    tick: 'text-primary',
    card: 'bg-surface-container-lowest',
    input: 'bg-surface-container-low text-on-surface placeholder:text-outline focus:shadow-[0_0_0_1px_rgba(0,108,73,0.2),0_0_0_3px_rgba(16,185,129,0.18)]',
    button: 'hero-gradient text-on-primary hover:shadow-[0_8px_30px_rgba(7,0,108,0.08)]',
    link: 'text-primary',
    error: 'text-error',
    badge: 'bg-primary-container/15 text-primary',
  },
  dark: {
    band: 'bg-[#10131a]',
    eyebrow: 'text-[#fd9c42]',
    title: 'text-[#fce8d2]',
    text: 'text-[#8f939c]',
    tick: 'text-[#fd9c42]',
    card: 'bg-[#171b22] shadow-[inset_0_0_0_1px_rgba(252,232,210,0.08)]',
    input: 'bg-[#090b0f] text-[#fce8d2] placeholder:text-[#8f939c] focus:shadow-[0_0_0_1px_rgba(253,156,66,0.35),0_0_0_3px_rgba(253,156,66,0.14)]',
    button: 'bg-[#fd9c42] text-[#282c34] hover:bg-[#ffb062]',
    link: 'text-[#fce8d2]',
    error: 'text-[#ffb4a9]',
    badge: 'bg-[rgba(253,156,66,0.14)] text-[#fd9c42]',
  },
}

/** The sign-up band above the footer. Dark is the studios pages; only colours change. */
export default function Newsletter({ tone = 'light' }: { tone?: 'light' | 'dark' }) {
  const { t } = useTranslation()
  const c = TONES[tone]
  const input = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState<Status>({ kind: 'idle' })
  const points = t('newsletter.points', { returnObjects: true }) as string[]
  const band = useRef<HTMLElement>(null)
  const { hash } = useLocation()

  // The browser only jumps to #newsletter by itself when the band is already in the
  // page as it loads. Arriving by a client-side navigation, or before the page has
  // rendered, it finds nothing to scroll to, so the band does it once it is there.
  useEffect(() => {
    if (hash === '#newsletter') band.current?.scrollIntoView()
  }, [hash])

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const email = String(data.get('email') ?? '').replace(/\p{Cc}/gu, '').trim()
    const request: NewsletterRequest = { email, consentVersion: NEWSLETTER_CONSENT_VERSION, website: String(data.get('nl-extra') ?? '').slice(0, 200) }
    // Checked against the Console's own schema, so what it would refuse is caught here.
    const field = invalidField({ ...request })
    if (field === 'email') {
      setStatus({ kind: 'error', message: t('newsletter.errorEmail'), field: true })
      input.current?.focus()
      return
    }
    if (field) return setStatus({ kind: 'error', message: t('newsletter.errorSend'), field: false })
    setStatus({ kind: 'sending' })
    try {
      await subscribe(request)
      setStatus({ kind: 'done', email })
    } catch (err) {
      const busy = err instanceof NewsletterError && err.status === 429
      setStatus({ kind: 'error', message: t(busy ? 'newsletter.errorBusy' : 'newsletter.errorSend'), field: false })
    }
  }

  const failed = status.kind === 'error'

  return (
    <section ref={band} id="newsletter" aria-labelledby="newsletter-title" className={`${c.band} w-full py-20 md:py-24 px-8 scroll-mt-20`}>
      <div className="max-w-7xl mx-auto flex flex-wrap items-center gap-x-16 gap-y-12">
        <div className="flex-[1_1_26rem] min-w-0 flex flex-col gap-5">
          <p className={`${c.eyebrow} text-xs font-bold uppercase tracking-[0.05em]`}>{t('newsletter.label')}</p>
          <h2 id="newsletter-title" className={`${c.title} font-headline font-extrabold text-4xl leading-[1.15] tracking-[-0.02em]`}>
            {t('newsletter.title')}
          </h2>
          <p className={`${c.text} font-body text-lg leading-relaxed max-w-[32.5rem]`}>{t('newsletter.description')}</p>
          <ul className={`${c.text} font-body text-[15px] leading-6 mt-2 flex flex-col gap-3`}>
            {points.map((point) => (
              <li key={point} className="flex items-center gap-3">
                <Check aria-hidden="true" weight="bold" className={`${c.tick} size-5 shrink-0`} />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>

        {status.kind === 'done' ? (
          <div role="status" className={`${c.card} flex-[1_1_26rem] min-w-0 rounded-xl p-8 sm:p-10 flex flex-col gap-5`}>
            <div aria-hidden="true" className={`${c.badge} size-14 rounded-lg flex items-center justify-center`}>
              <EnvelopeSimple weight="bold" className="size-7" />
            </div>
            <div className="flex flex-col gap-3">
              <p className={`${c.title} font-headline font-extrabold text-2xl leading-tight tracking-[-0.02em]`}>{t('newsletter.doneTitle')}</p>
              <p className={`${c.text} font-body leading-relaxed break-words`}>
                <Trans i18nKey="newsletter.doneText" values={{ email: status.email }} components={{ b: <strong className={c.title} /> }} />
              </p>
            </div>
            <button type="button" onClick={() => setStatus({ kind: 'idle' })} className={`${c.link} self-start font-bold underline underline-offset-4 hover:opacity-80`}>
              {t('newsletter.again')}
            </button>
          </div>
        ) : (
          <form noValidate onSubmit={submit} className={`${c.card} flex-[1_1_26rem] min-w-0 rounded-xl p-8 sm:p-10 flex flex-col gap-5`}>
            <div className="flex flex-col gap-2">
              <label htmlFor="nl-email" className={`${c.text} text-xs font-bold uppercase tracking-[0.05em]`}>{t('newsletter.email')}</label>
              <div className="flex flex-wrap gap-3">
                <input
                  ref={input}
                  id="nl-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  maxLength={254}
                  required
                  aria-invalid={failed && status.field ? true : undefined}
                  aria-describedby="nl-message"
                  placeholder={t('newsletter.emailPlaceholder')}
                  className={`${c.input} flex-[1_1_13.75rem] min-w-0 h-14 px-5 rounded-lg font-body text-base outline-none transition-shadow`}
                />
                <button type="submit" disabled={status.kind === 'sending'} className={`${c.button} shrink-0 h-14 px-8 rounded-lg font-body font-extrabold transition-all disabled:opacity-70`}>
                  {t(status.kind === 'sending' ? 'newsletter.sending' : failed && !status.field ? 'newsletter.retry' : 'newsletter.submit')}
                </button>
              </div>
              <p id="nl-message" role="alert" className={`${c.error} text-sm font-semibold ${failed ? '' : 'hidden'}`}>
                {failed ? status.message : ''}
              </p>
            </div>
            {/* The honeypot, sent as `website`. Its name and label give autofill and password
                managers nothing to match, and the data- attributes tell the common managers
                to skip it outright. */}
            <div className="absolute -left-[10000px] size-px overflow-hidden" aria-hidden="true">
              <label htmlFor="nl-extra">Leave this empty</label>
              <input id="nl-extra" name="nl-extra" type="text" tabIndex={-1} autoComplete="off" maxLength={200} data-1p-ignore="" data-lpignore="true" data-bwignore="" data-form-type="other" />
            </div>
            <p className={`${c.text} font-body text-[13px] leading-[1.55]`}>
              <Trans i18nKey="newsletter.consent" components={{ privacy: <a href="/privacy#website" className={`${c.link} underline underline-offset-[3px] hover:opacity-80`} /> }} />
            </p>
          </form>
        )}
      </div>
    </section>
  )
}
