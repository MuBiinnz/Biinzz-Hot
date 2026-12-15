import { describe, expect, it } from 'vitest'

import { NAVIGASI_SITUS, ariaCurrent } from './navigasi'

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
