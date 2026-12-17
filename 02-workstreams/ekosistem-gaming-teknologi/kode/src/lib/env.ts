import { z } from 'zod'

/** Baris env yang dibiarkan kosong (`NAMA=`) dianggap tidak diisi, sama seperti tidak ada. */
const opsional = <T extends z.ZodType>(skema: T) =>
  z.preprocess((v) => (v === '' ? undefined : v), skema.optional())

const envSchema = z
  .object({
    DATABASE_URL: z
      .string({ error: 'wajib diisi' })
      .regex(/^postgres(ql)?:\/\//, 'harus berupa URL PostgreSQL (postgres://...)'),
    PAYLOAD_SECRET: z
      .string({ error: 'wajib diisi' })
      .min(32, 'minimal 32 karakter (buat dengan: openssl rand -hex 32)'),
    NEXT_PUBLIC_SITE_URL: z.preprocess(
      (v) => (v === '' ? undefined : v),
      z.url('harus berupa URL').default('http://localhost:3000'),
    ),
    // Kunci token iklan (TDD §11.2). Opsional: tanpa nilai, kunci diturunkan dari PAYLOAD_SECRET.
    // Diisi terpisah agar token iklan bisa dirotasi tanpa mengganti PAYLOAD_SECRET.
    AD_TOKEN_SECRET: opsional(
      z.string().min(32, 'minimal 32 karakter (buat dengan: openssl rand -hex 32)'),
    ),
    // Cloudflare Turnstile (anti-spam form). Opsional: tanpa kunci, widget tidak tampil dan
    // verifikasi dilewati (honeypot + rate limit tetap aktif). Wajib diisi sebelum rilis (W5).
    TURNSTILE_SITE_KEY: opsional(z.string()),
    TURNSTILE_SECRET_KEY: opsional(z.string()),
    // Webhook alert error produksi (QA-07): Slack, Discord, Mattermost, Google Chat. Opsional:
    // kosong = tanpa alert. Wajib https, kecuali localhost untuk uji lokal.
    ALERT_WEBHOOK_URL: opsional(
      z.url({ error: 'harus berupa URL', abort: true }).refine((u) => {
        const { protocol, hostname } = new URL(u)
        return (
          protocol === 'https:' ||
          (protocol === 'http:' && /^(localhost|127\.0\.0\.1)$/.test(hostname))
        )
      }, 'harus https (http hanya untuk localhost)'),
    ),
  })
  .refine((e) => !!e.TURNSTILE_SITE_KEY === !!e.TURNSTILE_SECRET_KEY, {
    message: 'TURNSTILE_SITE_KEY dan TURNSTILE_SECRET_KEY harus diisi berpasangan',
    path: ['TURNSTILE_SECRET_KEY'],
  })

export type Env = z.infer<typeof envSchema>

/**
 * Memvalidasi variabel environment. Pesan error hanya menyebut nama variabel,
 * tidak pernah nilainya, agar rahasia tidak bocor ke log.
 */
export function parseEnv(source: Record<string, string | undefined>): Env {
  const hasil = envSchema.safeParse(source)
  if (hasil.success) return hasil.data

  const daftar = hasil.error.issues
    .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
    .join('\n')
  throw new Error(
    `Konfigurasi environment tidak valid:\n${daftar}\nLihat .env.example untuk daftar variabel.`,
  )
}

let cache: Env | undefined

/** Env tervalidasi untuk dipakai server. Gagal keras saat pertama dipanggil bila tidak valid. */
export function getEnv(): Env {
  cache ??= parseEnv(process.env)
  return cache
}

/** Rahasia untuk token HMAC iklan: `AD_TOKEN_SECRET`, atau `PAYLOAD_SECRET` bila kosong. */
export function rahasiaTokenIklan(env: Env = getEnv()): string {
  return env.AD_TOKEN_SECRET ?? env.PAYLOAD_SECRET
}
