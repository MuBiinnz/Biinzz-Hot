import { describe, expect, it } from 'vitest'

import { formatTanggal } from './tanggal'

describe('formatTanggal', () => {
  it('format Indonesia dengan zona Asia/Jakarta', () => {
    // 20:00 UTC = 03:00 WIB hari berikutnya.
    expect(formatTanggal('2026-12-14T20:00:00Z')).toBe('15 Desember 2026')
  })

  it('nilai kosong atau rusak menghasilkan null', () => {
    expect(formatTanggal(null)).toBeNull()
    expect(formatTanggal('bukan tanggal')).toBeNull()
  })
})
