import { describe, expect, it } from 'vitest'

import { UKURAN_HALAMAN, parseHalaman } from './paginasi'

describe('parseHalaman', () => {
  it('ukuran halaman 12 (backlog PUB-02)', () => {
    expect(UKURAN_HALAMAN).toBe(12)
  })

  it('angka bulat positif dipakai apa adanya', () => {
    expect(parseHalaman('1')).toBe(1)
    expect(parseHalaman('7')).toBe(7)
  })

  it('nilai kosong, rusak, nol, negatif, pecahan, atau array jatuh ke 1', () => {
    for (const nilai of [undefined, '', 'abc', '0', '-2', '1.5', '2e3', ' 3', '9'.repeat(20)]) {
      expect(parseHalaman(nilai)).toBe(1)
    }
    expect(parseHalaman(['4', '5'])).toBe(4)
  })
})
