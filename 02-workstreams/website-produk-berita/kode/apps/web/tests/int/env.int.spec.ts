// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import { validasiEnv } from '@/lib/env'

const KUNCI = Buffer.alloc(32, 7).toString('base64')
const sah = (): Record<string, string> => ({
  DATABASE_URI: 'postgresql://u:p@h:5432/d',
  PAYLOAD_SECRET: 'rahasia',
  PAYOUT_ENCRYPTION_KEY: KUNCI,
  SITE_URL: 'https://situs.example',
  WA_ADMIN: '6281234567890',
  TURNSTILE_SECRET_KEY: 'sk',
  TURNSTILE_SITE_KEY: 'pk',
  DEMO_ORIGIN: 'https://demo.example',
  RESEND_API_KEY: 're',
  R2_BUCKET: 'b',
  R2_ENDPOINT: 'e',
  R2_ACCESS_KEY_ID: 'a',
  R2_SECRET_ACCESS_KEY: 's',
})
const ubah = (patch: Record<string, string | undefined>) => ({ ...sah(), ...patch }) as NodeJS.ProcessEnv

describe('validasiEnv produksi', () => {
  it('lolos bila semua valid dan tanpa peringatan', () => {
    expect(validasiEnv(sah() as NodeJS.ProcessEnv, 'production')).toEqual([])
  })

  it('menyebut semua variabel wajib yang kosong sekaligus', () => {
    let pesan = ''
    try {
      validasiEnv({} as NodeJS.ProcessEnv, 'production')
    } catch (e) {
      pesan = (e as Error).message
    }
    for (const k of ['DATABASE_URI', 'PAYLOAD_SECRET', 'PAYOUT_ENCRYPTION_KEY', 'SITE_URL', 'WA_ADMIN', 'TURNSTILE_SECRET_KEY', 'TURNSTILE_SITE_KEY', 'DEMO_ORIGIN']) {
      expect(pesan).toContain(k)
    }
  })

  it.each([
    ['DATABASE_URI', undefined],
    ['PAYLOAD_SECRET', ''],
    ['WA_ADMIN', undefined],
    ['TURNSTILE_SECRET_KEY', ''],
    ['TURNSTILE_SITE_KEY', undefined],
    ['SITE_URL', undefined],
    ['DEMO_ORIGIN', undefined],
    ['PAYOUT_ENCRYPTION_KEY', undefined],
  ])('menolak %s kosong', (nama, nilai) => {
    expect(() => validasiEnv(ubah({ [nama]: nilai }), 'production')).toThrow(new RegExp(nama))
  })

  it('SITE_URL harus https dan bukan localhost', () => {
    for (const u of ['http://situs.example', 'https://localhost:3000', 'https://127.0.0.1', 'bukan-url']) {
      expect(() => validasiEnv(ubah({ SITE_URL: u }), 'production')).toThrow(/SITE_URL/)
    }
  })

  it('SITE_URL harus origin saja', () => {
    for (const u of ['https://situs.example/blog', 'https://situs.example/?a=1', 'https://situs.example/#x']) {
      expect(() => validasiEnv(ubah({ SITE_URL: u }), 'production')).toThrow(/origin saja/)
    }
    expect(validasiEnv(ubah({ SITE_URL: 'https://situs.example/' }), 'production')).toEqual([])
  })

  it('DEMO_ORIGIN harus https dan bukan origin opaque', () => {
    for (const u of ['http://demo.example', 'javascript:alert(1)', 'data:text/html,x']) {
      expect(() => validasiEnv(ubah({ DEMO_ORIGIN: u }), 'production')).toThrow(/DEMO_ORIGIN/)
    }
  })

  it('DEMO_ORIGIN harus beda origin dari SITE_URL', () => {
    expect(() => validasiEnv(ubah({ DEMO_ORIGIN: 'https://situs.example/jalur' }), 'production')).toThrow(/DEMO_ORIGIN/)
    expect(() => validasiEnv(ubah({ DEMO_ORIGIN: 'bukan-url' }), 'production')).toThrow(/DEMO_ORIGIN/)
  })

  it('PAYOUT_ENCRYPTION_KEY harus base64 tepat 32 byte', () => {
    expect(() => validasiEnv(ubah({ PAYOUT_ENCRYPTION_KEY: Buffer.alloc(16).toString('base64') }), 'production')).toThrow(/PAYOUT_ENCRYPTION_KEY/)
    expect(() => validasiEnv(ubah({ PAYOUT_ENCRYPTION_KEY: 'bukan base64 !!' }), 'production')).toThrow(/PAYOUT_ENCRYPTION_KEY/)
  })

  it('RESEND_API_KEY dan R2_* opsional: hanya peringatan', () => {
    const p = validasiEnv(
      ubah({ RESEND_API_KEY: undefined, R2_BUCKET: undefined, R2_ENDPOINT: undefined, R2_ACCESS_KEY_ID: undefined, R2_SECRET_ACCESS_KEY: undefined }),
      'production',
    )
    expect(p.join('\n')).toMatch(/RESEND_API_KEY/)
    expect(p.join('\n')).toMatch(/R2_/)
  })
})

describe('validasiEnv dev/test', () => {
  it('tidak pernah melempar, hanya mengembalikan peringatan', () => {
    for (const mode of ['development', 'test'] as const) {
      const p = validasiEnv({} as NodeJS.ProcessEnv, mode)
      expect(p.join('\n')).toMatch(/SITE_URL/)
    }
    vi.restoreAllMocks()
  })
})
