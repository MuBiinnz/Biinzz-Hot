import { describe, expect, it, vi } from 'vitest'

import {
  BATAS_ALERT_PER_JAM,
  JEDA_ALERT_SAMA_MS,
  PenyaringAlert,
  formatAlert,
  kirimAlert,
  kunciAlert,
  namaSitus,
} from './alert'

describe('PenyaringAlert', () => {
  it('pesan sama hanya lolos sekali per jeda, lalu lolos lagi dengan hitungan yang ditahan', () => {
    const p = new PenyaringAlert()
    expect(p.izinkan('a', 0)).toEqual({ boleh: true, ditahan: 0 })
    expect(p.izinkan('a', 1000)).toEqual({ boleh: false })
    expect(p.izinkan('a', JEDA_ALERT_SAMA_MS - 1)).toEqual({ boleh: false })
    expect(p.izinkan('a', JEDA_ALERT_SAMA_MS)).toEqual({ boleh: true, ditahan: 2 })
  })

  it('pesan berbeda tidak saling menahan', () => {
    const p = new PenyaringAlert()
    expect(p.izinkan('a', 0).boleh).toBe(true)
    expect(p.izinkan('b', 0).boleh).toBe(true)
  })

  it('total per jam dibatasi, lalu pulih setelah satu jam', () => {
    const p = new PenyaringAlert()
    for (let i = 0; i < BATAS_ALERT_PER_JAM; i++) expect(p.izinkan(`k${i}`, i).boleh).toBe(true)
    expect(p.izinkan('baru', 100).boleh).toBe(false)
    expect(p.izinkan('baru', 60 * 60 * 1000 + BATAS_ALERT_PER_JAM)).toEqual({
      boleh: true,
      ditahan: 1,
    })
  })
})

describe('kunciAlert & formatAlert', () => {
  it('kunci memakai pesan log + pesan error, bukan id request', () => {
    const a = kunciAlert('request gagal', { err: { message: 'x' }, requestId: '1' })
    const b = kunciAlert('request gagal', { err: { message: 'x' }, requestId: '2' })
    expect(a).toBe(b)
    expect(kunciAlert('request gagal', { err: { message: 'y' } })).not.toBe(a)
  })

  it('memuat nama situs, pesan, detail, dan jumlah yang ditahan; dipotong bila panjang', () => {
    const teks = formatAlert(
      'health check gagal',
      { path: '/api/sehat' },
      { situs: 'contoh.id', ditahan: 3 },
    )
    expect(teks).toContain('[contoh.id] health check gagal')
    expect(teks).toContain('/api/sehat')
    expect(teks).toContain('+3 alert lain ditahan')
    const panjang = formatAlert('x', { isi: 'a'.repeat(5000) })
    expect(panjang.length).toBeLessThanOrEqual(1500)
    expect(panjang.endsWith('…')).toBe(true)
  })
})

describe('namaSitus', () => {
  it('mengambil host dari NEXT_PUBLIC_SITE_URL; kosong atau rusak = undefined', () => {
    expect(namaSitus({ NEXT_PUBLIC_SITE_URL: 'https://contoh.id/x' })).toBe('contoh.id')
    expect(namaSitus({})).toBeUndefined()
    expect(namaSitus({ NEXT_PUBLIC_SITE_URL: 'bukan url' })).toBeUndefined()
  })
})

describe('kirimAlert', () => {
  const ok = () => vi.fn(async () => new Response(null, { status: 204 }))

  it('tanpa URL webhook tidak mengirim apa pun', async () => {
    const fetcher = ok()
    await kirimAlert('x', {}, { url: '', fetcher, penyaring: new PenyaringAlert() })
    expect(fetcher).not.toHaveBeenCalled()
  })

  it('POST JSON berisi text dan content (Slack/Discord)', async () => {
    const fetcher = ok()
    await kirimAlert(
      'db mati',
      { err: { message: 'ECONNREFUSED' } },
      {
        url: 'https://hooks.example/abc',
        fetcher,
        penyaring: new PenyaringAlert(),
      },
    )
    expect(fetcher).toHaveBeenCalledTimes(1)
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('https://hooks.example/abc')
    expect(init.method).toBe('POST')
    const body = JSON.parse(init.body as string)
    expect(body.text).toContain('db mati')
    expect(body.text).toContain('ECONNREFUSED')
    expect(body.content).toBe(body.text)
  })

  it('error berulang hanya dikirim sekali', async () => {
    const fetcher = ok()
    const penyaring = new PenyaringAlert()
    for (let i = 0; i < 5; i++) {
      await kirimAlert(
        'sama',
        { requestId: String(i) },
        { url: 'https://h.example', fetcher, penyaring },
      )
    }
    expect(fetcher).toHaveBeenCalledTimes(1)
  })

  it('webhook gagal atau menolak tidak melempar', async () => {
    const stderr = vi.spyOn(process.stderr, 'write').mockImplementation(() => true)
    const gagal = vi.fn(async () => {
      throw new TypeError('fetch failed')
    })
    await expect(
      kirimAlert(
        'a',
        {},
        { url: 'https://h.example', fetcher: gagal, penyaring: new PenyaringAlert() },
      ),
    ).resolves.toBeUndefined()
    const tolak = vi.fn(async () => new Response(null, { status: 404 }))
    await kirimAlert(
      'b',
      {},
      { url: 'https://h.example', fetcher: tolak, penyaring: new PenyaringAlert() },
    )
    expect(stderr.mock.calls.map((c) => String(c[0]))).toEqual([
      'alert webhook gagal: TypeError\n',
      'alert webhook menjawab 404\n',
    ])
    stderr.mockRestore()
  })
})
