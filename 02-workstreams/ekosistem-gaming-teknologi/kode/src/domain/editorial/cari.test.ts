import { describe, expect, it } from 'vitest'

import { normalisasiKueri, PANJANG_MAKS_KUERI, whereCari } from './cari'

describe('normalisasiKueri', () => {
  it('kosong, spasi saja, atau 1 huruf = null', () => {
    expect(normalisasiKueri(undefined)).toBeNull()
    expect(normalisasiKueri('   ')).toBeNull()
    expect(normalisasiKueri('a')).toBeNull()
  })

  it('memangkas dan merapatkan spasi; array memakai nilai pertama', () => {
    expect(normalisasiKueri('  roblox   update ')).toBe('roblox update')
    expect(normalisasiKueri(['gta', 'lain'])).toBe('gta')
  })

  it('dipotong ke panjang maksimum', () => {
    expect(normalisasiKueri('x'.repeat(500))).toHaveLength(PANJANG_MAKS_KUERI)
  })
})

describe('whereCari', () => {
  it('mencari di judul atau ringkasan', () => {
    expect(whereCari('gta')).toEqual({
      or: [{ title: { like: 'gta' } }, { excerpt: { like: 'gta' } }],
    })
  })
})
