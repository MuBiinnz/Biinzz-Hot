export type ModeEnv = 'production' | 'development' | 'test'

const WAJIB = ['DATABASE_URI', 'PAYLOAD_SECRET', 'WA_ADMIN', 'TURNSTILE_SECRET_KEY', 'TURNSTILE_SITE_KEY'] as const

const origin = (v: string | undefined): URL | null => {
  try {
    return v ? new URL(v) : null
  } catch {
    return null
  }
}

const base64Tepat32 = (v: string): boolean => /^[A-Za-z0-9+/]+={0,2}$/.test(v) && Buffer.from(v, 'base64').length === 32

// Mengembalikan daftar peringatan. Di produksi, variabel wajib yang kosong/tidak valid
// dilaporkan sekaligus lewat error; di dev/test hanya menjadi peringatan.
export function validasiEnv(env: NodeJS.ProcessEnv, mode: ModeEnv): string[] {
  const masalah: string[] = []
  for (const k of WAJIB) if (!env[k]?.trim()) masalah.push(`${k} wajib diisi`)

  const kunci = env.PAYOUT_ENCRYPTION_KEY?.trim()
  if (!kunci) masalah.push('PAYOUT_ENCRYPTION_KEY wajib diisi')
  else if (!base64Tepat32(kunci)) masalah.push('PAYOUT_ENCRYPTION_KEY harus base64 dari tepat 32 byte')

  const situs = origin(env.SITE_URL?.trim())
  if (!env.SITE_URL?.trim()) masalah.push('SITE_URL wajib diisi')
  else if (!situs || situs.protocol !== 'https:' || ['localhost', '127.0.0.1', '[::1]'].includes(situs.hostname)) {
    masalah.push('SITE_URL harus URL https dan bukan localhost/127.0.0.1')
  } else if ((situs.pathname !== '/' && situs.pathname !== '') || situs.search || situs.hash) {
    masalah.push('SITE_URL harus berupa origin saja tanpa path, query, atau hash, mis. https://domain.com')
  }

  if (!env.DEMO_ORIGIN?.trim()) masalah.push('DEMO_ORIGIN wajib diisi')
  else {
    const demo = origin(env.DEMO_ORIGIN.trim())
    if (!demo) masalah.push('DEMO_ORIGIN bukan URL yang valid')
    else if (demo.protocol !== 'https:' || demo.origin === 'null') masalah.push('DEMO_ORIGIN harus URL https')
    else if (situs && demo.origin === situs.origin) masalah.push('DEMO_ORIGIN harus beda origin dari SITE_URL')
  }

  const peringatan: string[] = []
  if (!env.RESEND_API_KEY?.trim()) peringatan.push('RESEND_API_KEY kosong: email tidak akan terkirim')
  const r2Kosong = ['R2_BUCKET', 'R2_ENDPOINT', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY'].filter((k) => !env[k]?.trim())
  if (r2Kosong.length) peringatan.push(`${r2Kosong.join(', ')} kosong: media disimpan di disk lokal`)

  if (mode === 'production') {
    if (masalah.length) throw new Error(`Variabel lingkungan tidak valid: ${masalah.join('; ')}`)
    return peringatan
  }
  return [...masalah.map((m) => `[${mode}] ${m}`), ...peringatan]
}
