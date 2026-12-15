import { describe, expect, it } from 'vitest'

import { bolehTampilPublik, hitungWaktuBaca, teksDariLexical, wherePublik } from './artikel'

const lexical = (...paragraf: string[]) => ({
  root: {
    type: 'root',
    children: paragraf.map((teks) => ({
      type: 'paragraph',
      children: [{ type: 'text', text: teks }],
    })),
  },
})

describe('teksDariLexical', () => {
  it('menggabungkan teks semua node, termasuk yang bersarang', () => {
    const state = {
      root: {
        type: 'root',
        children: [
          { type: 'heading', children: [{ type: 'text', text: 'Judul' }] },
          {
            type: 'list',
            children: [{ type: 'listitem', children: [{ type: 'text', text: 'butir satu' }] }],
          },
        ],
      },
    }
    expect(teksDariLexical(state)).toBe('Judul butir satu')
  })

  it('aman untuk nilai kosong atau rusak', () => {
    expect(teksDariLexical(null)).toBe('')
    expect(teksDariLexical(undefined)).toBe('')
    expect(teksDariLexical({})).toBe('')
    expect(teksDariLexical('bukan objek')).toBe('')
  })
})

describe('hitungWaktuBaca', () => {
  it('minimal 1 menit, termasuk untuk isi kosong', () => {
    expect(hitungWaktuBaca(null)).toBe(1)
    expect(hitungWaktuBaca(lexical('halo dunia'))).toBe(1)
  })

  it('200 kata per menit, dibulatkan ke atas', () => {
    expect(hitungWaktuBaca(lexical(Array(200).fill('kata').join(' ')))).toBe(1)
    expect(hitungWaktuBaca(lexical(Array(201).fill('kata').join(' ')))).toBe(2)
    expect(hitungWaktuBaca(lexical(Array(600).fill('kata').join(' ')))).toBe(3)
  })
})

describe('bolehTampilPublik (TDD §6.1 visibilitas)', () => {
  const sekarang = new Date('2026-12-15T10:00:00Z')

  it('published tampil', () => {
    expect(bolehTampilPublik({ status: 'published' }, sekarang)).toBe(true)
  })

  it('scheduled tampil hanya bila publishAt sudah lewat', () => {
    expect(
      bolehTampilPublik({ status: 'scheduled', publishAt: '2026-12-15T09:59:00Z' }, sekarang),
    ).toBe(true)
    expect(
      bolehTampilPublik({ status: 'scheduled', publishAt: '2026-12-15T10:01:00Z' }, sekarang),
    ).toBe(false)
    expect(bolehTampilPublik({ status: 'scheduled', publishAt: null }, sekarang)).toBe(false)
    // Tepi waktu: tepat pada jadwal sudah tampil, 1 ms sebelumnya belum.
    expect(
      bolehTampilPublik({ status: 'scheduled', publishAt: sekarang.toISOString() }, sekarang),
    ).toBe(true)
    expect(
      bolehTampilPublik(
        { status: 'scheduled', publishAt: new Date(sekarang.getTime() + 1).toISOString() },
        sekarang,
      ),
    ).toBe(false)
  })

  it('status lain tidak tampil', () => {
    for (const status of ['draft', 'submitted', 'in_review', 'approved', 'archived'] as const) {
      expect(bolehTampilPublik({ status }, sekarang)).toBe(false)
    }
  })
})

describe('wherePublik', () => {
  it('membentuk query published atau scheduled yang sudah jatuh tempo', () => {
    const sekarang = new Date('2026-12-15T10:00:00Z')
    expect(wherePublik(sekarang)).toEqual({
      or: [
        { status: { equals: 'published' } },
        {
          and: [
            { status: { equals: 'scheduled' } },
            { publishAt: { less_than_equal: '2026-12-15T10:00:00.000Z' } },
          ],
        },
      ],
    })
  })
})
