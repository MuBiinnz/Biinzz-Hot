import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { verifikasiTurnstile } from '@/lib/turnstile'

const URL_VERIFIKASI = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'

describe('verifikasiTurnstile', () => {
  beforeEach(() => {
    process.env.TURNSTILE_SECRET_KEY = 'rahasia-uji'
  })
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('mengirim secret, response, remoteip sebagai form dan true bila success', async () => {
    const spy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(JSON.stringify({ success: true })))
    expect(await verifikasiTurnstile('token-1', '1.2.3.4')).toBe(true)
    const [url, init] = spy.mock.calls[0]
    expect(url).toBe(URL_VERIFIKASI)
    expect(init?.method).toBe('POST')
    const body = init?.body as FormData
    expect(body.get('secret')).toBe('rahasia-uji')
    expect(body.get('response')).toBe('token-1')
    expect(body.get('remoteip')).toBe('1.2.3.4')
  })

  it('false bila success=false', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ success: false })))
    expect(await verifikasiTurnstile('x')).toBe(false)
  })

  it('false bila jaringan gagal', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'))
    expect(await verifikasiTurnstile('x')).toBe(false)
  })

  it('false tanpa secret dan tanpa memanggil fetch', async () => {
    delete process.env.TURNSTILE_SECRET_KEY
    const spy = vi.spyOn(globalThis, 'fetch')
    expect(await verifikasiTurnstile('x')).toBe(false)
    expect(spy).not.toHaveBeenCalled()
  })

  it('false bila token kosong', async () => {
    const spy = vi.spyOn(globalThis, 'fetch')
    expect(await verifikasiTurnstile('')).toBe(false)
    expect(spy).not.toHaveBeenCalled()
  })
})
