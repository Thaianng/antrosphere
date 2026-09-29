// Make a VAPID key pair for web push (run once: node scripts/vapid-keys.mjs), then store both as secrets of the calendar
// Worker; the private one never goes in code:
//   npx wrangler secret put VAPID_PUBLIC -c wrangler.lich.jsonc
//   npx wrangler secret put VAPID_PRIVATE -c wrangler.lich.jsonc
const { publicKey, privateKey } = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])
const raw = new Uint8Array(await crypto.subtle.exportKey('raw', publicKey)), jwk = await crypto.subtle.exportKey('jwk', privateKey)
console.log('VAPID_PUBLIC ', Buffer.from(raw).toString('base64url'))
console.log('VAPID_PRIVATE', jwk.d)
