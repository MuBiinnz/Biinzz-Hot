import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { ArtikelKartu } from '@/lib/berita/query'

import { KartuArtikel } from './KartuArtikel'
import { Paginasi, hrefHalaman } from './Paginasi'

const dasar: ArtikelKartu = {
  id: 1,
  title: 'Judul <b>uji</b>',
  slug: 'judul-uji',
  excerpt: 'Ringkasan singkat.',
  featuredImage: null,
  category: {
    id: 2,
    name: 'Roblox',
    slug: 'roblox',
    updatedAt: '',
    createdAt: '',
  },
  publishedAt: '2026-12-14T20:00:00Z',
  readingTime: 4,
  sponsored: false,
}

describe('KartuArtikel', () => {
  it('menautkan ke detail, menampilkan kategori, tanggal WIB, dan waktu baca', () => {
    const html = renderToStaticMarkup(<KartuArtikel artikel={dasar} />)
    expect(html).toContain('href="/berita/judul-uji"')
    expect(html).toContain('Roblox')
    expect(html).toContain('15 Desember 2026')
    expect(html).toContain('4 menit baca')
    expect(html).not.toContain('Konten Bersponsor')
  })

  it('judul di-escape (tidak dirender sebagai HTML)', () => {
    const html = renderToStaticMarkup(<KartuArtikel artikel={dasar} />)
    expect(html).toContain('Judul &lt;b&gt;uji&lt;/b&gt;')
  })

  it('artikel bersponsor selalu berlabel', () => {
    const html = renderToStaticMarkup(<KartuArtikel artikel={{ ...dasar, sponsored: true }} />)
    expect(html).toContain('Konten Bersponsor')
  })
})

describe('Paginasi', () => {
  it('halaman 1 memakai URL dasar tanpa query', () => {
    expect(hrefHalaman('/berita', 1)).toBe('/berita')
    expect(hrefHalaman('/berita', 3)).toBe('/berita?halaman=3')
    expect(hrefHalaman('/cari?q=gta', 2)).toBe('/cari?q=gta&halaman=2')
  })

  it('tidak dirender bila hanya satu halaman', () => {
    expect(renderToStaticMarkup(<Paginasi dasar="/berita" halaman={1} totalHalaman={1} />)).toBe('')
  })

  it('halaman pertama tanpa tautan sebelumnya, halaman tengah punya keduanya', () => {
    const awal = renderToStaticMarkup(<Paginasi dasar="/berita" halaman={1} totalHalaman={3} />)
    expect(awal).not.toContain('rel="prev"')
    expect(awal).toContain('href="/berita?halaman=2"')

    const tengah = renderToStaticMarkup(<Paginasi dasar="/berita" halaman={2} totalHalaman={3} />)
    expect(tengah).toContain('href="/berita"')
    expect(tengah).toContain('href="/berita?halaman=3"')
    expect(tengah).toContain('Halaman 2 dari 3')
  })
})
