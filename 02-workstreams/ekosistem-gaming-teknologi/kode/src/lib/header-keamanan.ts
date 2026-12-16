/**
 * Header keamanan untuk semua route (TDD §9). CSP di-enforce sejak QA-03 (W5).
 *
 * - `'unsafe-inline'` di script-src tetap dibutuhkan: skrip tema anti-flash dan data RSC Next.js
 *   ditulis inline. Konten pengguna tidak pernah dirender sebagai HTML mentah (Lexical + escaping
 *   React), jadi XSS ditutup di sumbernya; CSP membatasi asal skrip, frame, form, dan koneksi.
 * - Panel admin memakai editor kode Monaco (field JSON, mis. `meta` di Log audit) yang dimuat
 *   Payload dari cdn.jsdelivr.net, beserta web worker `blob:`. Izin itu hanya untuk `/admin`.
 * - Mode dev butuh `'unsafe-eval'` (React dev/HMR). Build production tidak.
 */
const CDN_MONACO = 'https://cdn.jsdelivr.net'
const TURNSTILE = 'https://challenges.cloudflare.com'

export function buatCsp({ admin = false, dev = false } = {}): string {
  const skrip = ["'self'", "'unsafe-inline'", TURNSTILE]
  if (dev) skrip.push("'unsafe-eval'")
  if (admin) skrip.push(CDN_MONACO)
  const gaya = ["'self'", "'unsafe-inline'", ...(admin ? [CDN_MONACO] : [])]
  const font = ["'self'", 'data:', ...(admin ? [CDN_MONACO] : [])]

  return [
    "default-src 'self'",
    `script-src ${skrip.join(' ')}`,
    `style-src ${gaya.join(' ')}`,
    "img-src 'self' data: blob: https:",
    `font-src ${font.join(' ')}`,
    `connect-src 'self' ${TURNSTILE}${admin ? ` ${CDN_MONACO}` : ''}`,
    `frame-src ${TURNSTILE}`,
    ...(admin ? ["worker-src 'self' blob:"] : []),
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ].join('; ')
}

type Header = { key: string; value: string }

export const HEADER_KEAMANAN: Header[] = [
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
]

/**
 * Aturan `headers()` Next.js. Bila dua aturan cocok dan memakai key yang sama, aturan terakhir
 * menang, jadi CSP admin menimpa CSP umum di `/admin`.
 */
export function aturanHeaderKeamanan(dev: boolean) {
  return [
    {
      source: '/:path*',
      headers: [...HEADER_KEAMANAN, { key: 'Content-Security-Policy', value: buatCsp({ dev }) }],
    },
    {
      source: '/admin/:path*',
      headers: [{ key: 'Content-Security-Policy', value: buatCsp({ admin: true, dev }) }],
    },
  ]
}
