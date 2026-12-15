import { describe, expect, it } from 'vitest'

import type { Peran } from '@/access/peran'

import type { StatusArtikel } from './artikel'
import {
  SISTEM,
  applyTransition,
  canTransition,
  daftarTransisi,
  type AktorTransisi,
  type ArtikelTransisi,
} from './transisi'

const SEKARANG = new Date('2026-12-15T10:00:00.000Z')
const NANTI = '2026-12-16T10:00:00.000Z'
const TADI = '2026-12-15T09:00:00.000Z'

const aktor = (role: Peran, id: number | string = 1): AktorTransisi => ({
  id,
  role,
  status: 'aktif',
})
const PEMILIK = aktor('contributor', 7)
const KONTRIBUTOR_LAIN = aktor('contributor', 8)
const EDITOR = aktor('editor', 2)
const ADMIN = aktor('admin', 3)
const SUPER = aktor('super-admin', 4)

const BODY = { root: { children: [{ children: [{ text: 'Isi artikel.' }] }] } }

const artikel = (
  status: StatusArtikel,
  tambahan: Partial<ArtikelTransisi> = {},
): ArtikelTransisi => ({
  id: 99,
  status,
  author: 7,
  title: 'Judul',
  slug: 'judul',
  excerpt: 'Ringkasan',
  body: BODY,
  category: 1,
  featuredImage: 5,
  publishAt: null,
  publishedAt: null,
  ...tambahan,
})

type Kasus = [StatusArtikel, StatusArtikel, AktorTransisi | typeof SISTEM, boolean, string?]

// Tabel TDD §6.1 baris per baris: siapa boleh, siapa tidak.
const TABEL: Kasus[] = [
  ['draft', 'submitted', PEMILIK, true],
  ['draft', 'submitted', EDITOR, true],
  ['draft', 'submitted', KONTRIBUTOR_LAIN, false],
  ['submitted', 'in_review', EDITOR, true],
  ['submitted', 'in_review', PEMILIK, false],
  ['in_review', 'revision_requested', EDITOR, true],
  ['in_review', 'revision_requested', PEMILIK, false],
  ['in_review', 'rejected', ADMIN, true],
  ['in_review', 'approved', EDITOR, true],
  ['in_review', 'approved', PEMILIK, false],
  ['revision_requested', 'submitted', PEMILIK, true],
  ['revision_requested', 'submitted', KONTRIBUTOR_LAIN, false],
  ['approved', 'scheduled', EDITOR, true],
  ['approved', 'published', EDITOR, true],
  ['approved', 'published', PEMILIK, false],
  ['scheduled', 'approved', EDITOR, true],
  ['published', 'archived', EDITOR, true],
  ['published', 'archived', PEMILIK, false],
  ['archived', 'published', ADMIN, true],
  ['archived', 'published', SUPER, true],
  ['archived', 'published', EDITOR, false],
]

const opsiUntuk = (ke: StatusArtikel) => ({
  notes: ke === 'revision_requested' || ke === 'rejected' ? 'Perbaiki paragraf dua.' : undefined,
  publishAt: ke === 'scheduled' ? NANTI : undefined,
})

describe('canTransition: tabel §6.1', () => {
  it.each(TABEL)('%s → %s oleh %o = %s', (dari, ke, oleh, hasil) => {
    const r = canTransition(artikel(dari), oleh, ke, SEKARANG, opsiUntuk(ke))
    expect(r.ok).toBe(hasil)
  })

  it('transisi di luar tabel ditolak untuk semua peran', () => {
    const tidakSah: [StatusArtikel, StatusArtikel][] = [
      ['draft', 'published'],
      ['draft', 'approved'],
      ['submitted', 'published'],
      ['submitted', 'approved'],
      ['rejected', 'submitted'],
      ['rejected', 'draft'],
      ['published', 'draft'],
      ['archived', 'draft'],
      ['approved', 'approved'],
    ]
    for (const [dari, ke] of tidakSah) {
      const r = canTransition(artikel(dari), SUPER, ke, SEKARANG, opsiUntuk(ke))
      expect(r, `${dari} → ${ke}`).toEqual({
        ok: false,
        kode: 'tidak_sah',
        reason: expect.any(String),
      })
    }
  })

  it('akun nonaktif atau tanpa sesi ditolak', () => {
    const nonaktif = { ...EDITOR, status: 'nonaktif' as const }
    expect(canTransition(artikel('submitted'), nonaktif, 'in_review', SEKARANG).ok).toBe(false)
    expect(canTransition(artikel('submitted'), null, 'in_review', SEKARANG)).toMatchObject({
      kode: 'sesi',
    })
    expect(canTransition(artikel('draft'), KONTRIBUTOR_LAIN, 'submitted', SEKARANG)).toMatchObject({
      kode: 'wewenang',
    })
  })

  it('pemilik dicocokkan juga saat author berupa objek terpopulasi', () => {
    const a = artikel('draft', { author: { id: 7 } })
    expect(canTransition(a, PEMILIK, 'submitted', SEKARANG).ok).toBe(true)
    expect(canTransition(a, aktor('contributor', '7'), 'submitted', SEKARANG).ok).toBe(true)
  })
})

describe('syarat transisi', () => {
  it.each(['title', 'slug', 'excerpt', 'category', 'featuredImage'] as const)(
    'submit butuh %s terisi',
    (field) => {
      const r = canTransition(artikel('draft', { [field]: null }), PEMILIK, 'submitted', SEKARANG)
      expect(r).toEqual({ ok: false, kode: 'syarat', reason: expect.stringMatching(/lengkapi/i) })
    },
  )

  it('submit butuh isi artikel berteks, bukan hanya spasi', () => {
    const kosong = { root: { children: [{ children: [{ text: '   ' }] }] } }
    expect(
      canTransition(artikel('draft', { body: kosong }), PEMILIK, 'submitted', SEKARANG).ok,
    ).toBe(false)
    expect(
      canTransition(artikel('revision_requested', { body: null }), PEMILIK, 'submitted', SEKARANG)
        .ok,
    ).toBe(false)
  })

  it.each(['revision_requested', 'rejected'] as const)('%s butuh catatan', (ke) => {
    const a = artikel('in_review')
    expect(canTransition(a, EDITOR, ke, SEKARANG).ok).toBe(false)
    expect(canTransition(a, EDITOR, ke, SEKARANG, { notes: '   ' }).ok).toBe(false)
    expect(canTransition(a, EDITOR, ke, SEKARANG, { notes: 'Tambahkan sumber.' }).ok).toBe(true)
  })

  it('catatan dibatasi 2000 karakter', () => {
    const r = canTransition(artikel('in_review'), EDITOR, 'rejected', SEKARANG, {
      notes: 'x'.repeat(2001),
    })
    expect(r.ok).toBe(false)
  })

  it('jadwal harus di masa depan', () => {
    const a = artikel('approved')
    expect(canTransition(a, EDITOR, 'scheduled', SEKARANG).ok).toBe(false)
    expect(canTransition(a, EDITOR, 'scheduled', SEKARANG, { publishAt: TADI }).ok).toBe(false)
    expect(
      canTransition(a, EDITOR, 'scheduled', SEKARANG, { publishAt: SEKARANG.toISOString() }).ok,
    ).toBe(false)
    expect(canTransition(a, EDITOR, 'scheduled', SEKARANG, { publishAt: 'bukan tanggal' }).ok).toBe(
      false,
    )
    expect(canTransition(a, EDITOR, 'scheduled', SEKARANG, { publishAt: NANTI }).ok).toBe(true)
  })

  it('scheduled → published hanya setelah waktunya tiba, oleh sistem atau editor+', () => {
    const belum = artikel('scheduled', { publishAt: NANTI })
    const sudah = artikel('scheduled', { publishAt: TADI })
    expect(canTransition(belum, SISTEM, 'published', SEKARANG).ok).toBe(false)
    expect(canTransition(belum, EDITOR, 'published', SEKARANG).ok).toBe(false)
    expect(canTransition(sudah, SISTEM, 'published', SEKARANG).ok).toBe(true)
    expect(canTransition(sudah, EDITOR, 'published', SEKARANG).ok).toBe(true)
    expect(canTransition(sudah, PEMILIK, 'published', SEKARANG).ok).toBe(false)
  })

  it('sistem hanya boleh menerbitkan jadwal, bukan transisi lain', () => {
    expect(canTransition(artikel('in_review'), SISTEM, 'approved', SEKARANG).ok).toBe(false)
  })
})

describe('applyTransition', () => {
  it('menolak dengan alasan yang sama dengan canTransition', () => {
    const r = applyTransition(artikel('draft'), KONTRIBUTOR_LAIN, 'submitted', SEKARANG)
    expect(r).toEqual(canTransition(artikel('draft'), KONTRIBUTOR_LAIN, 'submitted', SEKARANG))
  })

  it('menghasilkan patch, entri review, dan entri audit', () => {
    const r = applyTransition(artikel('in_review'), EDITOR, 'revision_requested', SEKARANG, {
      notes: '  Tambahkan sumber.  ',
    })
    expect(r).toEqual({
      ok: true,
      patch: { status: 'revision_requested' },
      review: {
        article: 99,
        actor: 2,
        fromStatus: 'in_review',
        toStatus: 'revision_requested',
        notes: 'Tambahkan sumber.',
      },
      audit: {
        actor: 2,
        action: 'artikel.transisi',
        entityType: 'articles',
        entityId: '99',
        meta: { dari: 'in_review', ke: 'revision_requested' },
      },
    })
  })

  it('approved → published mengisi publishedAt = sekarang', () => {
    const r = applyTransition(artikel('approved'), EDITOR, 'published', SEKARANG)
    expect(r.ok && r.patch).toEqual({ status: 'published', publishedAt: SEKARANG.toISOString() })
  })

  it('approved → scheduled menyimpan publishAt dan publishedAt = jadwal', () => {
    const r = applyTransition(artikel('approved'), EDITOR, 'scheduled', SEKARANG, {
      publishAt: NANTI,
    })
    expect(r.ok && r.patch).toEqual({ status: 'scheduled', publishAt: NANTI, publishedAt: NANTI })
    expect(r.ok && r.audit.meta).toEqual({ dari: 'approved', ke: 'scheduled', publishAt: NANTI })
  })

  it('scheduled → approved mengosongkan jadwal', () => {
    const r = applyTransition(
      artikel('scheduled', { publishAt: NANTI }),
      EDITOR,
      'approved',
      SEKARANG,
    )
    expect(r.ok && r.patch).toEqual({ status: 'approved', publishAt: null, publishedAt: null })
  })

  it('scheduled → published oleh sistem memakai waktu jadwal dan aktor null', () => {
    const r = applyTransition(
      artikel('scheduled', { publishAt: TADI }),
      SISTEM,
      'published',
      SEKARANG,
    )
    expect(r.ok && r.patch).toEqual({ status: 'published', publishedAt: TADI })
    expect(r.ok && r.review.actor).toBeNull()
    expect(r.ok && r.audit.actor).toBeNull()
  })

  it('archived → published mempertahankan publishedAt lama', () => {
    const r = applyTransition(
      artikel('archived', { publishedAt: TADI }),
      ADMIN,
      'published',
      SEKARANG,
    )
    expect(r.ok && r.patch).toEqual({ status: 'published' })
  })
})

describe('daftarTransisi', () => {
  it('pemilik draft hanya melihat submit', () => {
    expect(daftarTransisi(artikel('draft'), PEMILIK)).toEqual(['submitted'])
  })

  it('editor melihat pilihan review', () => {
    expect(daftarTransisi(artikel('in_review'), EDITOR)).toEqual([
      'revision_requested',
      'rejected',
      'approved',
    ])
  })

  it('kontributor lain, editor di arsip, dan status akhir tidak punya pilihan', () => {
    expect(daftarTransisi(artikel('draft'), KONTRIBUTOR_LAIN)).toEqual([])
    expect(daftarTransisi(artikel('archived'), EDITOR)).toEqual([])
    expect(daftarTransisi(artikel('rejected'), SUPER)).toEqual([])
    expect(daftarTransisi(artikel('published'), PEMILIK)).toEqual([])
  })
})
