import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { IsiArtikel } from './IsiArtikel'

const teks = (text: string) => ({
  type: 'text',
  text,
  format: 0,
  detail: 0,
  mode: 'normal',
  style: '',
  version: 1,
})
const tautan = (url: string, newTab = false) => ({
  type: 'link',
  version: 3,
  direction: null,
  format: '',
  indent: 0,
  fields: { url, newTab, linkType: 'custom' },
  children: [teks('klik')],
})
const state = (...children: unknown[]) =>
  ({
    root: {
      type: 'root',
      version: 1,
      direction: null,
      format: '',
      indent: 0,
      children: [
        {
          type: 'paragraph',
          version: 1,
          direction: null,
          format: '',
          indent: 0,
          textFormat: 0,
          children,
        },
      ],
    },
  }) as never

describe('IsiArtikel', () => {
  it('tautan javascript: dirender sebagai teks biasa, tanpa href', () => {
    const html = renderToStaticMarkup(<IsiArtikel data={state(tautan('javascript:alert(1)'))} />)
    expect(html).not.toContain('javascript:')
    expect(html).not.toContain('<a')
    expect(html).toContain('klik')
  })

  it('tautan eksternal tab baru diberi rel aman dan keterangan pembaca layar', () => {
    const html = renderToStaticMarkup(
      <IsiArtikel data={state(tautan('https://contoh.id', true))} />,
    )
    expect(html).toContain('href="https://contoh.id"')
    expect(html).toContain('rel="noopener noreferrer"')
    expect(html).toContain('(tab baru)')
  })

  it('artikel bersponsor menandai tautan keluar dengan rel sponsored', () => {
    const html = renderToStaticMarkup(
      <IsiArtikel data={state(tautan('https://sponsor.id'))} sponsored />,
    )
    expect(html).toContain('rel="noopener noreferrer sponsored"')
  })

  it('teks berisi HTML di-escape', () => {
    const html = renderToStaticMarkup(<IsiArtikel data={state(teks('<script>x</script>'))} />)
    expect(html).not.toContain('<script>')
    expect(html).toContain('&lt;script&gt;')
  })

  it('H1 di isi diturunkan ke H2', () => {
    const data = {
      root: {
        type: 'root',
        version: 1,
        direction: null,
        format: '',
        indent: 0,
        children: [
          {
            type: 'heading',
            tag: 'h1',
            version: 1,
            direction: null,
            format: '',
            indent: 0,
            children: [teks('Sub')],
          },
        ],
      },
    } as never
    const html = renderToStaticMarkup(<IsiArtikel data={data} />)
    expect(html).toContain('<h2>Sub</h2>')
    expect(html).not.toContain('<h1')
  })
})
