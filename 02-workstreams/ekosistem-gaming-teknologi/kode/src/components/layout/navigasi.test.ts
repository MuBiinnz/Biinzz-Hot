import { describe, expect, it } from 'vitest'

import { NAVIGASI_SITUS, ariaCurrent, navigasiSitus } from './navigasi'

const berita = NAVIGASI_SITUS.find((i) => i.href === '/berita')!
const beranda = NAVIGASI_SITUS.find((i) => i.href === '/')!

describe('ariaCurrent', () => {
  it('halaman itu sendiri = page', () => {
    expect(ariaCurrent('/berita', berita)).toBe('page')
    expect(ariaCurrent('/', beranda)).toBe('page')
  })

  it('halaman di dalam bagian = true', () => {
    for (const p of ['/berita/judul', '/kategori/roblox', '/tag/ai', '/penulis/budi']) {
      expect(ariaCurrent(p, berita)).toBe('true')
    }
  })

  it('beranda tidak aktif di halaman lain', () => {
    expect(ariaCurrent('/berita', beranda)).toBeUndefined()
    expect(ariaCurrent('/beritaku', berita)).toBeUndefined()
  })
})

describe('navigasiSitus', () => {
  it('Tentang hanya muncul bila halamannya terbit', () => {
    expect(navigasiSitus(false).map((i) => i.href)).not.toContain('/tentang')
    expect(navigasiSitus(true).map((i) => i.href)).toContain('/tentang')
  })
})
