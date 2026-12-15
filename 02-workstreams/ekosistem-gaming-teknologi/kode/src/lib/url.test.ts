import { describe, expect, it } from 'vitest'

import { apakahUrlHttp, validasiUrlHttp } from './url'

describe('apakahUrlHttp', () => {
  it('menerima http dan https', () => {
    expect(apakahUrlHttp('https://contoh.id/berita')).toBe(true)
    expect(apakahUrlHttp('http://contoh.id')).toBe(true)
  })

  it('menolak skema berbahaya dan teks bukan URL', () => {
    expect(apakahUrlHttp('javascript:alert(1)')).toBe(false)
    expect(apakahUrlHttp('data:text/html,hai')).toBe(false)
    expect(apakahUrlHttp('ftp://contoh.id')).toBe(false)
    expect(apakahUrlHttp('contoh.id')).toBe(false)
  })
})

describe('validasiUrlHttp', () => {
  it('kosong lolos, URL salah diberi pesan', () => {
    expect(validasiUrlHttp('')).toBe(true)
    expect(validasiUrlHttp(null)).toBe(true)
    expect(validasiUrlHttp('https://contoh.id')).toBe(true)
    expect(validasiUrlHttp('javascript:alert(1)')).toMatch(/http/)
  })
})
