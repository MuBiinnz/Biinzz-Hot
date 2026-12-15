import type { Metadata } from 'next'

import { gambarMedia } from './berita/gambar'
import { getEnv } from './env'
import { ambilPengaturanSitus } from './pengaturan-situs'
import { susunMetadata, type InputSeo } from './seo'

/** URL absolut di situs ini (untuk JSON-LD, sitemap, robots). */
export function urlSitus(path = '/'): string {
  return new URL(path, getEnv().NEXT_PUBLIC_SITE_URL).toString()
}

/** Metadata halaman dengan nama situs dan gambar OG bawaan dari pengaturan situs. */
export async function metadataSeo(input: InputSeo): Promise<Metadata> {
  const { siteName, defaultSeo } = await ambilPengaturanSitus()
  return susunMetadata(input, {
    siteName,
    gambarBawaan: gambarMedia(defaultSeo?.ogImage, 'w1200'),
  })
}

/** Judul halaman daftar; halaman ke-2 dst. diberi penanda agar title tetap unik. */
export function judulDaftar(judul: string, halaman: number): string {
  return halaman > 1 ? `${judul} (halaman ${halaman})` : judul
}
