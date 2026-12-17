import { describe, expect, it } from 'vitest'

import { parseEnv, rahasiaTokenIklan } from './env'

const valid = {
  DATABASE_URL: 'postgres://user:pass@localhost:5433/biinzzhot',
  PAYLOAD_SECRET: 'a'.repeat(64),
  NEXT_PUBLIC_SITE_URL: 'http://localhost:3000',
}

describe('parseEnv', () => {
  it('menerima env lengkap dan valid', () => {
    const env = parseEnv(valid)
    expect(env.DATABASE_URL).toBe(valid.DATABASE_URL)
    expect(env.PAYLOAD_SECRET).toBe(valid.PAYLOAD_SECRET)
    expect(env.NEXT_PUBLIC_SITE_URL).toBe('http://localhost:3000')
  })

  it('memakai default NEXT_PUBLIC_SITE_URL bila kosong', () => {
    const { NEXT_PUBLIC_SITE_URL: _, ...tanpaUrl } = valid
    expect(parseEnv(tanpaUrl).NEXT_PUBLIC_SITE_URL).toBe('http://localhost:3000')
  })

  it('menolak env kosong dan menyebut semua variabel yang kurang', () => {
    expect(() => parseEnv({})).toThrow(/DATABASE_URL[\s\S]*PAYLOAD_SECRET/)
  })

  it('menolak DATABASE_URL yang bukan postgres', () => {
    expect(() => parseEnv({ ...valid, DATABASE_URL: 'mongodb://localhost/db' })).toThrow(
      /DATABASE_URL/,
    )
  })

  it('menolak PAYLOAD_SECRET yang terlalu pendek', () => {
    expect(() => parseEnv({ ...valid, PAYLOAD_SECRET: 'pendek' })).toThrow(/PAYLOAD_SECRET/)
  })

  it('tidak membocorkan nilai rahasia di pesan error', () => {
    const rahasia = 'rahasia-sangat-pendek'
    try {
      parseEnv({ ...valid, PAYLOAD_SECRET: rahasia })
      expect.unreachable()
    } catch (e) {
      expect(String(e)).not.toContain(rahasia)
    }
  })
})

describe('parseEnv: Turnstile', () => {
  const dasar = {
    DATABASE_URL: 'postgres://u:p@localhost:5432/db',
    PAYLOAD_SECRET: 'x'.repeat(32),
  }

  it('boleh kosong keduanya atau terisi keduanya', () => {
    expect(() => parseEnv(dasar)).not.toThrow()
    expect(() =>
      parseEnv({ ...dasar, TURNSTILE_SITE_KEY: 'situs', TURNSTILE_SECRET_KEY: 'rahasia' }),
    ).not.toThrow()
  })

  it('baris kosong di berkas env (NAMA=) sama dengan tidak diisi', () => {
    const env = parseEnv({
      ...dasar,
      TURNSTILE_SITE_KEY: '',
      TURNSTILE_SECRET_KEY: '',
      NEXT_PUBLIC_SITE_URL: '',
    })
    expect(env.TURNSTILE_SITE_KEY).toBeUndefined()
    expect(env.NEXT_PUBLIC_SITE_URL).toBe('http://localhost:3000')
    expect(() =>
      parseEnv({ ...dasar, TURNSTILE_SITE_KEY: 'situs', TURNSTILE_SECRET_KEY: '' }),
    ).toThrow(/berpasangan/)
  })

  it('hanya satu yang terisi ditolak tanpa menampilkan nilainya', () => {
    expect(() => parseEnv({ ...dasar, TURNSTILE_SITE_KEY: 'situs-publik' })).toThrow(/berpasangan/)
    try {
      parseEnv({ ...dasar, TURNSTILE_SECRET_KEY: 'nilai-rahasia-xyz' })
    } catch (e) {
      expect(String(e)).not.toContain('nilai-rahasia-xyz')
    }
  })
})

describe('parseEnv: AD_TOKEN_SECRET', () => {
  const dasar = {
    DATABASE_URL: 'postgres://u:p@localhost:5432/db',
    PAYLOAD_SECRET: 'p'.repeat(32),
  }

  it('kosong = memakai PAYLOAD_SECRET', () => {
    expect(rahasiaTokenIklan(parseEnv(dasar))).toBe('p'.repeat(32))
    expect(rahasiaTokenIklan(parseEnv({ ...dasar, AD_TOKEN_SECRET: '' }))).toBe('p'.repeat(32))
  })

  it('terisi = dipakai; terlalu pendek ditolak tanpa menampilkan nilainya', () => {
    expect(rahasiaTokenIklan(parseEnv({ ...dasar, AD_TOKEN_SECRET: 'i'.repeat(32) }))).toBe(
      'i'.repeat(32),
    )
    expect(() => parseEnv({ ...dasar, AD_TOKEN_SECRET: 'pendek-rahasia' })).toThrow(
      /AD_TOKEN_SECRET/,
    )
    try {
      parseEnv({ ...dasar, AD_TOKEN_SECRET: 'pendek-rahasia' })
    } catch (e) {
      expect(String(e)).not.toContain('pendek-rahasia')
    }
  })
})

describe('parseEnv: ALERT_WEBHOOK_URL', () => {
  const dasar = { ...valid }

  it('opsional; https diterima; http hanya untuk localhost', () => {
    expect(parseEnv(dasar).ALERT_WEBHOOK_URL).toBeUndefined()
    expect(parseEnv({ ...dasar, ALERT_WEBHOOK_URL: '' }).ALERT_WEBHOOK_URL).toBeUndefined()
    expect(
      parseEnv({ ...dasar, ALERT_WEBHOOK_URL: 'https://hooks.slack.com/services/x' })
        .ALERT_WEBHOOK_URL,
    ).toBe('https://hooks.slack.com/services/x')
    expect(
      parseEnv({ ...dasar, ALERT_WEBHOOK_URL: 'http://127.0.0.1:9999/hook' }).ALERT_WEBHOOK_URL,
    ).toBe('http://127.0.0.1:9999/hook')
  })

  it('http ke host lain dan nilai bukan URL ditolak', () => {
    expect(() => parseEnv({ ...dasar, ALERT_WEBHOOK_URL: 'http://hooks.example/x' })).toThrow(
      /ALERT_WEBHOOK_URL: harus https/,
    )
    expect(() => parseEnv({ ...dasar, ALERT_WEBHOOK_URL: 'bukan-url' })).toThrow(
      /ALERT_WEBHOOK_URL/,
    )
  })
})
