// @vitest-environment node
import { createElement } from 'react'
import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import { KontenAman } from '@/components/KontenAman'

const teks = (t: string) => ({ type: 'text', version: 1, text: t, format: 0, detail: 0, mode: 'normal', style: '' })
const tautan = (type: 'link' | 'autolink', url: string, label: string) => ({
  type,
  version: 3,
  direction: 'ltr',
  format: '',
  indent: 0,
  fields: { linkType: 'custom', url, newTab: false },
  children: [teks(label)],
})
const dok = (...anak: unknown[]) =>
  ({
    root: { type: 'root', version: 1, direction: 'ltr', format: '', indent: 0, children: [{ type: 'paragraph', version: 1, direction: 'ltr', format: '', indent: 0, children: anak }] },
  }) as unknown as SerializedEditorState

describe('KontenAman tautan', () => {
  it('membuang href untuk javascript: dan data:, mempertahankan teks', () => {
    const html = renderToStaticMarkup(
      createElement(KontenAman, {
        data: dok(
          tautan('link', 'javascript:alert(1)', 'klik-js'),
          tautan('link', 'data:text/html,<script>1</script>', 'klik-data'),
          tautan('autolink', 'javascript:alert(2)', 'auto-js'),
        ),
      }),
    )
    expect(html).toContain('klik-js')
    expect(html).toContain('klik-data')
    expect(html).toContain('auto-js')
    expect(html).not.toMatch(/javascript:/i)
    expect(html).not.toMatch(/href="data:/i)
    expect(html).not.toContain('<a')
  })

  it('tautan aman tetap menjadi <a href>', () => {
    const html = renderToStaticMarkup(
      createElement(KontenAman, { data: dok(tautan('link', 'https://aman.example/x', 'aman'), tautan('link', '/berita/y', 'dalam')) }),
    )
    expect(html).toContain('href="https://aman.example/x"')
    expect(html).toContain('href="/berita/y"')
  })
})

describe('deskripsi produk (konverter yang sama dipakai halaman produk)', () => {
  it('tautan javascript: dan data: pada deskripsi dirender tanpa href', () => {
    const html = renderToStaticMarkup(
      createElement(KontenAman, {
        data: dok(tautan('link', 'javascript:void(0)', 'unduh'), tautan('link', 'data:text/html;base64,AAAA', 'lihat')),
      }),
    )
    expect(html).toContain('unduh')
    expect(html).not.toMatch(/javascript:|href="data:|<a/i)
  })
})
