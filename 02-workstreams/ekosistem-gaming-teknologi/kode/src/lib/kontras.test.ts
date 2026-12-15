import { describe, expect, it } from 'vitest'

import { rasioKontras } from './kontras'

describe('rasioKontras (WCAG 2.x)', () => {
  it('hitam di atas putih = 21', () => {
    expect(rasioKontras('#000000', '#FFFFFF')).toBeCloseTo(21, 5)
  })

  it('simetris terhadap urutan warna', () => {
    expect(rasioKontras('#FFFFFF', '#000000')).toBeCloseTo(21, 5)
  })

  it('#777777 di atas putih ≈ 4.48 (gagal 4.5)', () => {
    const r = rasioKontras('#777777', '#FFFFFF')
    expect(r).toBeCloseTo(4.48, 2)
    expect(r).toBeLessThan(4.5)
  })

  it('menerima hex 3 digit', () => {
    expect(rasioKontras('#fff', '#000')).toBeCloseTo(21, 5)
  })

  it('menolak format warna yang tidak valid', () => {
    expect(() => rasioKontras('merah', '#000')).toThrow()
  })
})
