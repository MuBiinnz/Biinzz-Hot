import { describe, expect, it } from 'vitest'

import { apakahUrlHttp, hrefAman, validasiUrlHttp } from './url'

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

describe('hrefAman', () => {
  it('meloloskan skema aman dan path internal', () => {
    expect(hrefAman('https://contoh.id/a')).toBe('https://contoh.id/a')
    expect(hrefAman('mailto:tim@contoh.id')).toBe('mailto:tim@contoh.id')
    expect(hrefAman('tel:+62812')).toBe('tel:+62812')
    expect(hrefAman('/berita/abc')).toBe('/berita/abc')
    expect(hrefAman('#bagian')).toBe('#bagian')
  })

  it('menolak skema berbahaya dan URL protokol-relatif', () => {
    for (const v of [
      'javascript:alert(1)',
      ' JavaScript:alert(1)',
      'data:text/html,x',
      'vbscript:x',
      '//jahat.example',
      '/\\jahat.example',
      'bukan url',
      '',
      null,
      undefined,
    ]) {
      expect(hrefAman(v)).toBeNull()
    }
  })
})
