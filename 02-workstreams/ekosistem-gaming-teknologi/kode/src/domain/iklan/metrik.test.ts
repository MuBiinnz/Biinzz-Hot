import { describe, expect, it } from 'vitest'

import {
  MASA_TOKEN_MS,
  PembatasEvent,
  bacaToken,
  buatToken,
  formatCtr,
  garamHarian,
  hashPengunjung,
  hitungCtr,
  kunciDedupe,
  pastiBot,
} from './metrik'

const RAHASIA = 'r'.repeat(40)
const T0 = Date.UTC(2027, 0, 10, 12, 0, 0)
const isi = { creativeId: 7, campaignId: 3, slotKey: 'beranda-atas', issuedAt: T0 }

describe('token HMAC', () => {
  it('token sah bisa dibaca kembali dan aman untuk path URL', () => {
    const t = buatToken(isi, RAHASIA)
    expect(t).toMatch(/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/)
    expect(bacaToken(t, RAHASIA, T0 + 1000)).toEqual({ ok: true, isi })
  })

  it('isi diubah atau rahasia lain → tanda tidak cocok', () => {
    const t = buatToken(isi, RAHASIA)
    const [data, sig] = t.split('.')
    const palsu = Buffer.from(JSON.stringify({ c: 8, k: 3, s: 'beranda-atas', t: T0 })).toString(
      'base64url',
    )
    expect(bacaToken(`${palsu}.${sig}`, RAHASIA, T0)).toEqual({ ok: false, alasan: 'tanda' })
    expect(bacaToken(t, 's'.repeat(40), T0)).toEqual({ ok: false, alasan: 'tanda' })
    expect(bacaToken(`${data}.${sig}x`, RAHASIA, T0)).toEqual({ ok: false, alasan: 'tanda' })
  })

  it('format rusak ditolak', () => {
    for (const t of ['', 'abc', 'a.b.c', '.', 'x'.repeat(600)]) {
      expect(bacaToken(t, RAHASIA, T0)).toMatchObject({ ok: false })
    }
  })

  it('berlaku 30 menit; token dari masa depan > 1 menit ditolak', () => {
    const t = buatToken(isi, RAHASIA)
    expect(bacaToken(t, RAHASIA, T0 + MASA_TOKEN_MS).ok).toBe(true)
    expect(bacaToken(t, RAHASIA, T0 + MASA_TOKEN_MS + 1)).toEqual({
      ok: false,
      alasan: 'kedaluwarsa',
      isi,
    })
    expect(bacaToken(t, RAHASIA, T0 - 2 * 60_000)).toMatchObject({
      ok: false,
      alasan: 'kedaluwarsa',
    })
  })
})

describe('pengunjung & dedupe', () => {
  it('garam berganti tiap hari UTC; hash berbeda antar hari', () => {
    const hari1 = garamHarian(RAHASIA, T0)
    expect(garamHarian(RAHASIA, T0 + 11 * 3600_000)).toBe(hari1)
    const hari2 = garamHarian(RAHASIA, T0 + 12 * 3600_000)
    expect(hari2).not.toBe(hari1)
    expect(hashPengunjung('1.2.3.4', 'UA', hari1)).not.toBe(hashPengunjung('1.2.3.4', 'UA', hari2))
    expect(hashPengunjung('1.2.3.4', 'UA', hari1)).not.toContain('1.2.3.4')
  })

  it('kunci dedupe sama dalam jendela 30 menit, beda jenis/creative/jendela', () => {
    const v = 'v'.repeat(64)
    const awalJendela = Math.floor(T0 / 1_800_000) * 1_800_000
    const k = kunciDedupe('impression', 7, v, awalJendela)
    expect(kunciDedupe('impression', 7, v, awalJendela + 1_799_999)).toBe(k)
    expect(kunciDedupe('impression', 7, v, awalJendela + 1_800_000)).not.toBe(k)
    expect(kunciDedupe('click', 7, v, awalJendela)).not.toBe(k)
    expect(kunciDedupe('impression', 8, v, awalJendela)).not.toBe(k)
  })
})

describe('filter bot', () => {
  it('menolak UA kosong, bot, crawler, dan alat otomatis; menerima browser biasa', () => {
    for (const ua of [
      '',
      null,
      'Googlebot/2.1 (+http://www.google.com/bot.html)',
      'Mozilla/5.0 (compatible; bingbot/2.0)',
      'curl/8.0.1',
      'python-requests/2.31',
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 HeadlessChrome/120.0',
    ]) {
      expect(pastiBot(ua), String(ua)).toBe(true)
    }
    expect(
      pastiBot(
        'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36',
      ),
    ).toBe(false)
  })
})

describe('PembatasEvent', () => {
  it('maks. 60 event per menit per pengunjung; jendela bergeser', () => {
    const p = new PembatasEvent()
    for (let i = 0; i < 60; i++) expect(p.boleh('a', T0 + i)).toBe(true)
    expect(p.boleh('a', T0 + 100)).toBe(false)
    expect(p.boleh('b', T0 + 100)).toBe(true)
    expect(p.boleh('a', T0 + 60_001)).toBe(true)
  })

  it('penuh() memeriksa tanpa mencatat', () => {
    const p = new PembatasEvent(2, 1000)
    expect(p.penuh('a', T0)).toBe(false)
    p.boleh('a', T0)
    expect(p.penuh('a', T0)).toBe(false)
    p.boleh('a', T0 + 1)
    expect(p.penuh('a', T0 + 2)).toBe(true)
    expect(p.penuh('a', T0 + 1001)).toBe(false)
  })

  it('jumlah kunci di memori dibatasi', () => {
    const p = new PembatasEvent(60, 60_000, 10)
    for (let i = 0; i < 50; i++) p.boleh(`k${i}`, T0)
    expect((p as unknown as { catatan: Map<string, number[]> }).catatan.size).toBeLessThanOrEqual(
      10,
    )
  })
})

describe('CTR', () => {
  it('klik/impresi; impresi 0 → 0 dan "—"', () => {
    expect(hitungCtr(5, 200)).toBe(0.025)
    expect(hitungCtr(3, 0)).toBe(0)
    expect(formatCtr(0, 0)).toBe('—')
    expect(formatCtr(5, 200)).toBe('2,50%')
    expect(formatCtr(1, 3)).toBe('33,33%')
  })
})
