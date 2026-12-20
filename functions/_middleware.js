/**
 * Zugangsschutz für Cloudflare Pages (Basic Auth).
 * Das Passwort liegt nur in Cloudflare (Pages-Projekt → Einstellungen →
 * Variablen und Secrets → SITE_PASSWORD), nie im Repository.
 * Ohne gesetztes Passwort bleibt die Seite komplett gesperrt.
 */
const REALM = 'Perspektiv (privat)'

function timingSafeEqual(a, b) {
  const enc = new TextEncoder()
  const x = enc.encode(a)
  const y = enc.encode(b)
  let diff = x.length ^ y.length
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0)
  return diff === 0
}

function deny(status, text, withChallenge) {
  const headers = {
    'Content-Type': 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Robots-Tag': 'noindex, nofollow, noarchive',
  }
  if (withChallenge) headers['WWW-Authenticate'] = `Basic realm="${REALM}", charset="UTF-8"`
  return new Response(text, { status, headers })
}

export async function onRequest(context) {
  const password = context.env.SITE_PASSWORD
  if (!password) return deny(503, 'Zugang ist noch nicht eingerichtet.', false)

  const auth = context.request.headers.get('Authorization') || ''
  const [scheme, encoded] = auth.split(' ')
  if (scheme === 'Basic' && encoded) {
    let decoded = ''
    try {
      decoded = new TextDecoder().decode(Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0)))
    } catch {
      decoded = ''
    }
    const given = decoded.slice(decoded.indexOf(':') + 1)
    if (timingSafeEqual(given, password)) {
      const res = await context.next()
      const out = new Response(res.body, res)
      out.headers.set('Cache-Control', 'private, no-cache')
      out.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive')
      return out
    }
  }
  return deny(401, 'Bitte anmelden.', true)
}
