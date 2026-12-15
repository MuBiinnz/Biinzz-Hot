import { readFileSync } from 'fs'
import path from 'path'
import { describe, expect, it } from 'vitest'

import { rasioKontras } from './kontras'

/**
 * Penjaga kontras: membaca token warna langsung dari globals.css (sumber kebenaran,
 * lihat DESIGN.md) agar perubahan warna yang merusak WCAG AA langsung gagal di CI.
 */
const css = readFileSync(path.resolve(__dirname, '../app/(situs)/globals.css'), 'utf8')

function bacaBlok(selektor: string): Record<string, string> {
  const awal = css.indexOf(selektor)
  if (awal < 0) throw new Error(`Blok ${selektor} tidak ditemukan di globals.css`)
  const isi = css.slice(css.indexOf('{', awal) + 1, css.indexOf('}', awal))
  return Object.fromEntries(
    [...isi.matchAll(/--warna-([a-z-]+):\s*(#[0-9a-fA-F]{3,6})/g)].map((m) => [m[1], m[2]]),
  )
}

const TEMA = {
  terang: bacaBlok(':root {'),
  gelap: bacaBlok("[data-theme='dark'] {"),
}

// [teks/elemen, latar, minimum]
const PASANGAN: [string, string, number][] = [
  ['teks', 'latar', 4.5],
  ['teks', 'permukaan', 4.5],
  ['teks-redup', 'latar', 4.5],
  ['teks-redup', 'permukaan', 4.5],
  ['di-aksen', 'aksen', 4.5],
  ['aksen-teks', 'latar', 4.5],
  ['aksen-teks', 'permukaan', 4.5],
  ['teks', 'aksen-lembut', 4.5],
  ['sukses', 'latar', 4.5],
  ['sukses', 'permukaan', 4.5],
  ['bahaya', 'latar', 4.5],
  ['bahaya', 'permukaan', 4.5],
  // Non-teks (WCAG 1.4.11): batas kontrol, isi tombol, cincin fokus.
  ['aksen', 'latar', 3],
  ['aksen', 'permukaan', 3],
  ['garis-kontrol', 'latar', 3],
  ['garis-kontrol', 'permukaan', 3],
  ['fokus', 'latar', 3],
  ['fokus', 'permukaan', 3],
  // Di atas isi aksen (tombol utama), cincin fokus memakai warna di-aksen.
  ['di-aksen', 'aksen', 3],
]

describe.each(Object.entries(TEMA))('token tema %s', (_nama, token) => {
  it.each(PASANGAN)('%s di atas %s ≥ %s:1', (depan, belakang, minimum) => {
    expect(token[depan], `token --warna-${depan}`).toBeDefined()
    expect(token[belakang], `token --warna-${belakang}`).toBeDefined()
    expect(rasioKontras(token[depan], token[belakang])).toBeGreaterThanOrEqual(minimum)
  })
})
