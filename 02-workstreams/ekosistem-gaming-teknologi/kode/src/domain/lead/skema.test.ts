import { describe, expect, it } from 'vitest'

import { validasiLead } from './skema'

const valid = {
  nama: '  Budi Santoso ',
  email: 'budi@contoh.id',
  pesan: 'Saya butuh website company profile untuk usaha saya.',
  setuju: 'on',
}

describe('validasiLead', () => {
  it('isian minimal valid, spasi dipangkas, field opsional kosong jadi undefined', () => {
    const h = validasiLead({ ...valid, telepon: '', perusahaan: '  ' })
    expect(h.ok).toBe(true)
    if (!h.ok) return
    expect(h.data.nama).toBe('Budi Santoso')
    expect(h.data.telepon).toBeUndefined()
    expect(h.data.perusahaan).toBeUndefined()
  })

  it('field wajib kosong menghasilkan pesan per field', () => {
    const h = validasiLead({})
    expect(h.ok).toBe(false)
    if (h.ok) return
    expect(Object.keys(h.galat).sort()).toEqual(['email', 'nama', 'pesan', 'setuju'])
    expect(h.galat.nama).toMatch(/wajib/)
  })

  it('string kosong dari form (bukan field hilang) juga disebut wajib diisi', () => {
    const h = validasiLead({ nama: '  ', email: '', pesan: '' })
    expect(h.ok).toBe(false)
    if (h.ok) return
    expect(h.galat.nama).toBe('Nama wajib diisi.')
    expect(h.galat.email).toBe('Email wajib diisi.')
    expect(h.galat.pesan).toBe('Pesan wajib diisi.')
  })

  it('email dan telepon salah format ditolak dengan pesan jelas', () => {
    const h = validasiLead({ ...valid, email: 'bukan-email', telepon: 'abc' })
    expect(h.ok).toBe(false)
    if (h.ok) return
    expect(h.galat.email).toMatch(/Format email/)
    expect(h.galat.telepon).toMatch(/angka/)
  })

  it('pesan terlalu pendek atau terlalu panjang ditolak', () => {
    expect(validasiLead({ ...valid, pesan: 'pendek' }).ok).toBe(false)
    expect(validasiLead({ ...valid, pesan: 'x'.repeat(2001) }).ok).toBe(false)
  })

  it('layanan dan anggaran yang tidak dikenal diabaikan, bukan error', () => {
    const h = validasiLead({ ...valid, layanan: '1; DROP TABLE', anggaran: 'sejuta' })
    expect(h.ok).toBe(true)
    if (!h.ok) return
    expect(h.data.layanan).toBeUndefined()
    expect(h.data.anggaran).toBeUndefined()
    const h2 = validasiLead({ ...valid, layanan: '7', anggaran: '5-15jt' })
    expect(h2.ok && h2.data.layanan).toBe(7)
    expect(h2.ok && h2.data.anggaran).toBe('5-15jt')
  })

  it('tanpa centang persetujuan ditolak', () => {
    const h = validasiLead({ ...valid, setuju: undefined })
    expect(h.ok).toBe(false)
  })
})
