import { describe, expect, it } from 'vitest'

import { buatSlug } from './slug'

describe('buatSlug', () => {
  it('mengubah teks menjadi huruf kecil dengan tanda hubung', () => {
    expect(buatSlug('Review Game Terbaru 2026!')).toBe('review-game-terbaru-2026')
  })

  it('menghapus diakritik dan karakter non-alfanumerik', () => {
    expect(buatSlug('Pokémon: Édition Spéciale & Co.')).toBe('pokemon-edition-speciale-co')
  })

  it('merapikan tanda hubung di awal, akhir, dan berurutan', () => {
    expect(buatSlug('  --Halo   Dunia--  ')).toBe('halo-dunia')
  })

  it('membatasi panjang maksimal 80 karakter tanpa tanda hubung di ujung', () => {
    const slug = buatSlug('kata '.repeat(40))
    expect(slug.length).toBeLessThanOrEqual(80)
    expect(slug.endsWith('-')).toBe(false)
  })

  it('mengembalikan string kosong bila tidak ada karakter valid', () => {
    expect(buatSlug('!!!')).toBe('')
  })
})
