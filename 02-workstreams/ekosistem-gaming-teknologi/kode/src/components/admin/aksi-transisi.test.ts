import { describe, expect, it } from 'vitest'

import { labelAksi, perluIsian } from './aksi-transisi'

describe('aksi transisi admin', () => {
  it('label membedakan konteks status asal', () => {
    expect(labelAksi('draft', 'submitted')).toBe('Kirim ke editor')
    expect(labelAksi('revision_requested', 'submitted')).toBe('Kirim ulang ke editor')
    expect(labelAksi('in_review', 'approved')).toBe('Setujui')
    expect(labelAksi('scheduled', 'approved')).toBe('Batalkan jadwal')
    expect(labelAksi('approved', 'published')).toBe('Terbitkan sekarang')
    expect(labelAksi('archived', 'published')).toBe('Terbitkan ulang')
  })

  it('revisi/tolak minta catatan, jadwal minta waktu, arsip minta konfirmasi', () => {
    expect(perluIsian('in_review', 'revision_requested')).toBe('catatan')
    expect(perluIsian('in_review', 'rejected')).toBe('catatan')
    expect(perluIsian('approved', 'scheduled')).toBe('jadwal')
    expect(perluIsian('published', 'archived')).toBe('konfirmasi')
    expect(perluIsian('draft', 'submitted')).toBeNull()
    expect(perluIsian('in_review', 'approved')).toBeNull()
  })
})
