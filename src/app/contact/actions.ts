'use server'
import { headers } from 'next/headers'
import { validatePing } from '@/lib/contact'
import { deliverPing } from '@/lib/mail'
import { checkTrap } from '@/lib/guard'
import { clientKeyFrom, createLimiter } from '@/lib/ratelimit'

export type PingState = { status: 'idle' | 'sent' | 'error'; error?: string }

// Per visitor: 3 pings per 10 minutes. Site-wide: 30 per hour, so a burst can
// never spend more than a fraction of the mail provider's daily allowance.
const limiter = createLimiter({
  perKey: { max: 3, windowMs: 10 * 60_000 },
  global: { max: 30, windowMs: 60 * 60_000 },
})

async function clientKey(): Promise<string> {
  return clientKeyFrom(await headers())
}

export async function sendPing(_prev: PingState, formData: FormData): Promise<PingState> {
  const input = {
    from: String(formData.get('from') ?? ''),
    message: String(formData.get('message') ?? ''),
  }
  const result = validatePing(input)
  if (!result.ok) return { status: 'error', error: result.error }

  // Number('') is 0, which would read as an hours-long fill time; an absent
  // or empty stamp must fail the timing check, not sail through it.
  const stamp = formData.get('t')
  const verdict = checkTrap({
    honeypot: String(formData.get('website') ?? ''),
    renderedAt: typeof stamp === 'string' && stamp !== '' ? Number(stamp) : NaN,
    now: Date.now(),
  })
  // Bots get a convincing success and nothing is sent.
  if (verdict === 'bot') return { status: 'sent' }
  if (verdict === 'too-fast') return { status: 'error', error: 'SENT TOO FAST. WAIT A MOMENT AND TRY AGAIN' }

  if (!limiter.allow(await clientKey())) {
    return { status: 'error', error: 'TOO MANY PINGS FROM HERE. TRY AGAIN LATER' }
  }

  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey && process.env.NODE_ENV !== 'production') {
    // Local dev without a key: log instead of failing so the form stays usable.
    console.log('[BS-01 PING]', JSON.stringify(input))
    return { status: 'sent' }
  }

  const to = process.env.CONTACT_TO
  if (!to) {
    console.error('[BS-01 PING] CONTACT_TO is not set')
    return { status: 'error', error: 'MAIL NOT CONFIGURED. TRY AGAIN LATER' }
  }

  const sent = await deliverPing(input, {
    apiKey,
    to,
    from: process.env.CONTACT_FROM,
  })
  if (!sent.ok) {
    console.error('[BS-01 PING] delivery failed:', sent.error)
    return { status: 'error', error: `${sent.error}. TRY AGAIN LATER` }
  }
  return { status: 'sent' }
}
