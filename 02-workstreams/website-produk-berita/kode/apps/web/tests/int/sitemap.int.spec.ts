// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest'
import type { Payload } from 'payload'
import { jsonLdAman } from '@/lib/seo'
import { bersihkan, buatUser, getTestPayload } from '../helpers/payload'

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC',
  'base64',
)

describe('jsonLdAman', () => {
  it('meloloskan < agar konten tidak keluar dari tag script', () => {
    const s = jsonLdAman({ headline: '</script><script>alert(1)</script>' })
    expect(s).not.toContain('<')
    expect(s).toContain('\\u003c/script>')
    expect(JSON.parse(s).headline).toBe('</script><script>alert(1)</script>')
  })
})

describe('sitemap dan robots', () => {
  let payload: Payload

  beforeEach(async () => {
    payload = await getTestPayload()
    await bersihkan(payload)
  })

  it('memuat artikel/produk terbit saja tanpa kurasi dan diturunkan', async () => {
    await buatUser(payload, { role: 'admin' })
    const penulis = await buatUser(payload, { role: 'penulis', nama: 'Pena Satu' })
    const dev = await buatUser(payload, { role: 'developer', nama: 'Dev Satu' })
    await buatUser(payload, { role: 'penulis', status: 'menunggu', nama: 'Belum Disetujui' })
    const media = await payload.create({
      collection: 'media',
      data: { alt: 's' },
      file: { data: PNG, mimetype: 'image/png', name: 's.png', size: PNG.length },
      overrideAccess: true,
    })
    const jenis = await payload.create({ collection: 'jenis-produk', data: { nama: 'Game', slug: 'game' }, overrideAccess: true })
    const art = (judul: string, extra: Record<string, unknown>) =>
      payload.create({
        collection: 'artikel',
        data: { judul, sampul: media.id, penulis: penulis.id, status: 'terbit', ...extra } as never,
        overrideAccess: true,
      })
    await art('Berita Terbit', {})
    await art('Berita Kurasi', { jenis: 'kurasi', sumberUrl: 'https://s.example.test/x' })
    await art('Berita Turun', { status: 'diturunkan' })
    const prd = (nama: string, status: 'terbit' | 'diturunkan') =>
      payload.create({
        collection: 'produk',
        data: { nama, jenis: jenis.id, sampul: media.id, pemilik: dev.id, status },
        overrideAccess: true,
      })
    await prd('Game Terbit', 'terbit')
    await prd('Game Turun', 'diturunkan')

    const { default: sitemap } = await import('@/app/sitemap')
    const urls = (await sitemap()).map((e) => e.url)
    const path = (u: string) => new URL(u).pathname
    const paths = urls.map(path)
    expect(paths).toContain('/berita/berita-terbit')
    expect(paths).not.toContain('/berita/berita-kurasi')
    expect(paths).not.toContain('/berita/berita-turun')
    expect(paths).toContain('/produk/game-terbit')
    expect(paths).not.toContain('/produk/game-turun')
    expect(paths).toContain('/developer/dev-satu')
    expect(paths).toContain('/penulis/pena-satu')
    expect(paths).not.toContain('/penulis/belum-disetujui')
    for (const p of ['/', '/produk', '/berita', '/jasa-web', '/tentang', '/kontak', '/faq', '/daftar']) {
      expect(paths).toContain(p)
    }
  })

  it('robots melarang /admin dan /api serta menunjuk sitemap', async () => {
    const { default: robots } = await import('@/app/robots')
    const r = robots()
    const rule = Array.isArray(r.rules) ? r.rules[0] : r.rules
    expect(rule.disallow).toEqual(expect.arrayContaining(['/admin', '/api']))
    expect(String(r.sitemap)).toMatch(/\/sitemap\.xml$/)
  })
})
