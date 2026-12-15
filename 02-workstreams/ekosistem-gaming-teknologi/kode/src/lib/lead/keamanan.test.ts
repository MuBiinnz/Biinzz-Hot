import { describe, expect, it, vi } from 'vitest'

import { ambilIp, hashIp, verifikasiTurnstile } from './keamanan'

const h = (isi: Record<string, string>) => new Headers(isi)

describe('ambilIp', () => {
  it('mengambil entri pertama X-Forwarded-For', () => {
    expect(ambilIp(h({ 'x-forwarded-for': '203.0.113.5, 10.0.0.1' }))).toBe('203.0.113.5')
  })

  it('jatuh ke X-Real-IP lalu nilai bawaan', () => {
    expect(ambilIp(h({ 'x-real-ip': '198.51.100.7' }))).toBe('198.51.100.7')
    expect(ambilIp(h({}))).toBe('tidak-diketahui')
  })
})

describe('hashIp', () => {
  it('deterministik, bergaram, dan tidak memuat IP mentah', () => {
    const a = hashIp('203.0.113.5', 'garam-a')
    expect(a).toBe(hashIp('203.0.113.5', 'garam-a'))
    expect(a).not.toBe(hashIp('203.0.113.5', 'garam-b'))
    expect(a).not.toContain('203.0.113.5')
    expect(a).toMatch(/^[0-9a-f]{64}$/)
  })
})

describe('verifikasiTurnstile', () => {
  it('tanpa secret: dimatikan dan lolos', async () => {
    expect(await verifikasiTurnstile(undefined, '1.1.1.1', {})).toBe(true)
  })

  it('dengan secret: token kosong ditolak tanpa memanggil Cloudflare', async () => {
    const ambil = vi.fn()
    expect(await verifikasiTurnstile(undefined, '1.1.1.1', { secret: 's', ambil })).toBe(false)
    expect(ambil).not.toHaveBeenCalled()
  })

  it('mengikuti jawaban Cloudflare dan gagal tertutup saat galat jaringan', async () => {
    const lolos = vi.fn(async () => Response.json({ success: true }))
    const tolak = vi.fn(async () => Response.json({ success: false }))
    const putus = vi.fn(async () => {
      throw new Error('jaringan')
    })
    expect(await verifikasiTurnstile('t', '1.1.1.1', { secret: 's', ambil: lolos })).toBe(true)
    expect(await verifikasiTurnstile('t', '1.1.1.1', { secret: 's', ambil: tolak })).toBe(false)
    expect(await verifikasiTurnstile('t', '1.1.1.1', { secret: 's', ambil: putus })).toBe(false)
  })
})
