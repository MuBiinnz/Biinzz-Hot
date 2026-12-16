import { describe, expect, it } from 'vitest'

import { STATUS_KAMPANYE } from '@/domain/iklan/konstanta'

import { labelAksiKampanye, perluAlasan } from './aksi-kampanye'

describe('aksi kampanye', () => {
  it('setiap status tujuan punya label kata kerja, bukan kode status', () => {
    for (const ke of STATUS_KAMPANYE.filter((s) => s !== 'draft')) {
      expect(labelAksiKampanye('draft', ke)).not.toBe(ke)
    }
    expect(labelAksiKampanye('paused', 'active')).toBe('Lanjutkan tayang')
    expect(labelAksiKampanye('scheduled', 'active')).toBe('Tayangkan sekarang')
  })

  it('jeda, tolak, dan batal meminta alasan', () => {
    expect(STATUS_KAMPANYE.filter(perluAlasan)).toEqual(['paused', 'rejected', 'cancelled'])
  })
})
