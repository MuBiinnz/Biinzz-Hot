import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { Wordmark } from '../layout/Wordmark'
import { Lencana } from './Lencana'
import { Masukan } from './Masukan'
import { Tombol } from './Tombol'

const render = (el: React.ReactElement) => {
  const div = new DOMParserLite(renderToStaticMarkup(el))
  return div
}

/** Parser sederhana berbasis string, cukup untuk memeriksa atribut tanpa DOM. */
class DOMParserLite {
  constructor(public html: string) {}
  attr(tag: string, nama: string): string | null {
    const el = new RegExp(`<${tag}\\b[^>]*>`).exec(this.html)?.[0]
    if (!el) return null
    return new RegExp(`\\s${nama}="([^"]*)"`).exec(el)?.[1] ?? null
  }
  has(tag: string) {
    return new RegExp(`<${tag}\\b`).test(this.html)
  }
}

describe('Tombol', () => {
  it('tanpa href menjadi <button type="button">', () => {
    const r = render(<Tombol>Simpan</Tombol>)
    expect(r.has('button')).toBe(true)
    expect(r.attr('button', 'type')).toBe('button')
    expect(r.attr('button', 'class')).toContain('potongan-hud')
  })

  it('dengan href menjadi tautan <a href>, bukan button', () => {
    const r = render(<Tombol href="/kontak">Hubungi kami</Tombol>)
    expect(r.has('button')).toBe(false)
    expect(r.attr('a', 'href')).toBe('/kontak')
  })

  it('meneruskan disabled dan type submit', () => {
    const r = render(
      <Tombol type="submit" disabled varian="sekunder">
        Kirim
      </Tombol>,
    )
    expect(r.attr('button', 'type')).toBe('submit')
    expect(r.html).toMatch(/<button[^>]*\sdisabled=""/)
    expect(r.attr('button', 'class')).not.toContain('potongan-hud')
  })
})

describe('Masukan', () => {
  it('label terhubung ke input dan menandai field wajib', () => {
    const r = render(<Masukan label="Email" name="email" type="email" required />)
    expect(r.attr('label', 'for')).toBe(r.attr('input', 'id'))
    expect(r.html).toContain('(wajib)')
    expect(r.attr('input', 'aria-invalid')).toBeNull()
  })

  it('petunjuk dan galat terhubung lewat aria-describedby', () => {
    const r = render(
      <Masukan
        label="Email"
        name="email"
        petunjuk="Kami balas ke alamat ini."
        galat="Format email tidak valid."
      />,
    )
    const id = r.attr('input', 'id')
    expect(r.attr('input', 'aria-invalid')).toBe('true')
    expect(r.attr('input', 'aria-describedby')).toBe(`${id}-petunjuk ${id}-galat`)
    expect(r.html).toContain(`id="${id}-galat"`)
    expect(r.html).toContain('Format email tidak valid.')
  })
})

describe('Wordmark & Lencana', () => {
  it('memberi aksen pada akhiran "Hot"', () => {
    const r = render(<Wordmark nama="BiinzzHot" />)
    expect(r.html).toMatch(/Biinzz<span class="text-aksen-teks">Hot<\/span>/)
  })

  it('nama tanpa akhiran "Hot" ditampilkan apa adanya', () => {
    expect(render(<Wordmark nama="Merek Baru" />).html).toContain('Merek Baru')
  })

  it('lencana menampilkan teks statusnya', () => {
    expect(render(<Lencana nada="aksen">Segera hadir</Lencana>).html).toContain('Segera hadir')
  })
})
