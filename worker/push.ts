// Web push without a payload (RFC 8030 + VAPID, RFC 8292): a POST to the subscription's endpoint signed with the site's
// key; the service worker then asks /api/push/today what to show. Without a payload nothing needs encrypting.
const b64u = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const unb64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))

/** The push services browsers use; anything else is refused, so a subscription can't point the Worker at another host. */
export function pushEndpoint(e: unknown) {
  if (typeof e !== 'string' || e.length > 1000) return null
  try {
    const u = new URL(e)
    const ok = u.protocol === 'https:' && (u.hostname === 'fcm.googleapis.com' || u.hostname === 'web.push.apple.com' || u.hostname.endsWith('.push.services.mozilla.com') || u.hostname.endsWith('.notify.windows.com'))
    return ok ? u.href : null
  } catch { return null }
}

/** Send one empty push. `pub` is the public key (uncompressed P-256 point, base64url), `priv` its private scalar d (base64url).
 *  Resolves to the push service's status: 201 sent, 404 or 410 the subscription is gone. */
export async function sendPush(endpoint: string, pub: string, priv: string, subject: string) {
  const p = unb64u(pub), key = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: b64u(p.slice(1, 33)), y: b64u(p.slice(33, 65)), d: priv, ext: true }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign'])
  const enc = (o: unknown) => b64u(new TextEncoder().encode(JSON.stringify(o)))
  const head = `${enc({ typ: 'JWT', alg: 'ES256' })}.${enc({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject })}`
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(head)) // raw r‖s, as JWT wants
  const r = await fetch(endpoint, { method: 'POST', headers: { Authorization: `vapid t=${head}.${b64u(sig)}, k=${pub}`, TTL: String(12 * 3600), Urgency: 'normal' } })
  return r.status
}
