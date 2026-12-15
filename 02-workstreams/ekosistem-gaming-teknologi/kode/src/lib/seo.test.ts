import { describe, expect, it } from 'vitest'

import { jsonLdAman, jsonLdNewsArticle, pathDaftar, susunMetadata } from './seo'

const konteks = {
  siteName: 'BiinzzHot',
  gambarBawaan: { url: '/og.png', width: 1200, height: 630 },
}

describe('susunMetadata', () => {
  it('canonical = path, OG/Twitter terisi, gambar bawaan dipakai bila halaman tanpa gambar', () => {
    const m = susunMetadata({ judul: 'Berita', deskripsi: 'Isi', path: '/berita' }, konteks)
    expect(m.alternates?.canonical).toBe('/berita')
    expect(m.openGraph).toMatchObject({
      url: '/berita',
      siteName: 'BiinzzHot',
      locale: 'id_ID',
      type: 'website',
      images: [konteks.gambarBawaan],
    })
    expect(m.twitter).toMatchObject({ card: 'summary_large_image', images: ['/og.png'] })
  })

  it('judulAbsolut melewati template judul layout', () => {
    const m = susunMetadata({ judul: 'BiinzzHot', path: '/', judulAbsolut: true }, konteks)
    expect(m.title).toEqual({ absolute: 'BiinzzHot' })
  })

  it('canonical eksplisit menang; artikel membawa waktu terbit; tanpa gambar = kartu summary', () => {
    const m = susunMetadata(
      {
        judul: 'A',
        path: '/berita/a',
        canonical: 'https://sumber.id/a',
        tipe: 'article',
        terbit: '2026-12-01T00:00:00.000Z',
      },
      { siteName: 'X' },
    )
    expect(m.alternates?.canonical).toBe('https://sumber.id/a')
    expect(m.openGraph).toMatchObject({
      type: 'article',
      publishedTime: '2026-12-01T00:00:00.000Z',
    })
    expect(m.twitter).toMatchObject({ card: 'summary' })
    expect(m.description).toBeUndefined()
  })
})

describe('pathDaftar', () => {
  it('halaman 1 tanpa query, halaman lain dengan query', () => {
    expect(pathDaftar('/berita', 1)).toBe('/berita')
    expect(pathDaftar('/kategori/game', 3)).toBe('/kategori/game?halaman=3')
  })
})

describe('JSON-LD', () => {
  it('jsonLdAman meng-escape < agar isi CMS tidak bisa menutup tag script', () => {
    const s = jsonLdAman({ headline: '</script><script>alert(1)</script>' })
    expect(s).not.toContain('<')
    expect(JSON.parse(s).headline).toBe('</script><script>alert(1)</script>')
  })

  it('NewsArticle memakai penulis bila ada, penerbit bila tidak', () => {
    const penerbit = { nama: 'BiinzzHot', url: 'https://biinzz.test' }
    const a = jsonLdNewsArticle({
      judul: 'J',
      url: 'https://biinzz.test/berita/j',
      terbit: '2026-12-01',
      penulis: { nama: 'Rina', url: 'https://biinzz.test/penulis/rina' },
      penerbit,
    })
    expect(a).toMatchObject({
      '@type': 'NewsArticle',
      headline: 'J',
      dateModified: '2026-12-01',
      author: { '@type': 'Person', name: 'Rina' },
    })
    const b = jsonLdNewsArticle({ judul: 'J', url: 'u', penerbit })
    expect(b.author).toMatchObject({ '@type': 'Organization', name: 'BiinzzHot' })
  })
})
