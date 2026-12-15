import { describe, expect, it } from 'vitest'

import { rencanaNotifikasi } from './notifikasi'

describe('rencanaNotifikasi', () => {
  it('submit memberi tahu editor', () => {
    expect(rencanaNotifikasi('Rilis Baru', 'submitted')).toEqual({
      penerima: 'editor',
      type: 'artikel.dikirim',
      message: 'Artikel "Rilis Baru" menunggu review.',
    })
  })

  it('keputusan editor memberi tahu penulis, dengan catatan bila ada', () => {
    expect(rencanaNotifikasi('A', 'revision_requested', '  Tambahkan sumber. ')).toMatchObject({
      penerima: 'penulis',
      type: 'artikel.revisi',
      message: 'Editor meminta revisi untuk "A". Catatan: Tambahkan sumber.',
    })
    expect(rencanaNotifikasi('A', 'rejected', 'Duplikat.')?.message).toBe(
      'Artikel "A" ditolak. Catatan: Duplikat.',
    )
    expect(rencanaNotifikasi('A', 'published')?.type).toBe('artikel.terbit')
  })

  it('catatan panjang diringkas maks. 200 karakter', () => {
    const r = rencanaNotifikasi('A', 'rejected', 'x'.repeat(500))
    const catatan = r?.message.split('Catatan: ')[1] ?? ''
    expect(catatan.length).toBe(200)
    expect(catatan.endsWith('…')).toBe(true)
  })

  it('status yang tidak dihasilkan transisi tidak menghasilkan notifikasi', () => {
    expect(rencanaNotifikasi('A', 'draft')).toBeNull()
  })
})
