import { createHash } from 'crypto'

/**
 * IP klien dari header proxy. Situs berjalan di belakang reverse proxy (Caddy) yang mengisi
 * X-Forwarded-For; entri pertama adalah IP klien. Tanpa header: 'tidak-diketahui'.
 */
export function ambilIp(headers: Pick<Headers, 'get'>): string {
  const xff = headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  return xff || headers.get('x-real-ip')?.trim() || 'tidak-diketahui'
}

/** Hash IP bergaram: cukup untuk rate limit, tanpa menyimpan IP mentah (minimisasi data). */
export function hashIp(ip: string, garam: string): string {
  return createHash('sha256').update(`${garam}:${ip}`).digest('hex')
}

const URL_SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'

/**
 * Verifikasi token Turnstile. Tanpa secret (dev/test), verifikasi dimatikan dan selalu lolos.
 * Galat jaringan dianggap gagal (fail closed) agar bot tidak lolos saat Cloudflare tidak terjangkau.
 */
export async function verifikasiTurnstile(
  token: string | undefined,
  ip: string,
  { secret, ambil = fetch }: { secret?: string; ambil?: typeof fetch },
): Promise<boolean> {
  if (!secret) return true
  if (!token) return false
  try {
    const res = await ambil(URL_SITEVERIFY, {
      method: 'POST',
      body: new URLSearchParams({ secret, response: token, remoteip: ip }),
      signal: AbortSignal.timeout(5000),
    })
    const hasil = (await res.json()) as { success?: boolean }
    return hasil.success === true
  } catch {
    return false
  }
}
