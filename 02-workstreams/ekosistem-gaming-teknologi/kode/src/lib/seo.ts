import type { Metadata } from 'next'

/** Gambar Open Graph (URL boleh relatif; `metadataBase` di layout menjadikannya absolut). */
export interface GambarOg {
  url: string
  width?: number
  height?: number
  alt?: string
}

export interface InputSeo {
  judul: string
  deskripsi?: string | null
  /** Path halaman ini, mis. `/berita/slug`. Jadi canonical bila `canonical` kosong. */
  path: string
  /** Canonical eksplisit (mis. artikel yang terbit ulang dari sumber lain). */
  canonical?: string | null
  gambar?: GambarOg | null
  tipe?: 'website' | 'article'
  /** Lewati template `%s | Nama Situs` (dipakai beranda agar nama situs tidak dobel). */
  judulAbsolut?: boolean
  terbit?: string | null
  diubah?: string | null
}

export interface KonteksSeo {
  siteName: string
  gambarBawaan?: GambarOg | null
}

/**
 * Metadata lengkap satu halaman: title, description, canonical, Open Graph, Twitter.
 * `openGraph` halaman menggantikan milik layout seluruhnya, jadi siteName/locale ikut diisi di sini.
 */
export function susunMetadata(input: InputSeo, konteks: KonteksSeo): Metadata {
  const deskripsi = input.deskripsi || undefined
  const kanon = input.canonical || input.path
  const gambar = input.gambar ?? konteks.gambarBawaan ?? undefined
  return {
    title: input.judulAbsolut ? { absolute: input.judul } : input.judul,
    description: deskripsi,
    alternates: { canonical: kanon },
    openGraph: {
      title: input.judul,
      description: deskripsi,
      url: kanon,
      siteName: konteks.siteName,
      locale: 'id_ID',
      images: gambar ? [gambar] : undefined,
      ...(input.tipe === 'article'
        ? {
            type: 'article',
            publishedTime: input.terbit ?? undefined,
            modifiedTime: input.diubah ?? undefined,
          }
        : { type: 'website' }),
    },
    twitter: {
      card: gambar ? 'summary_large_image' : 'summary',
      title: input.judul,
      description: deskripsi,
      images: gambar ? [gambar.url] : undefined,
    },
  }
}

/** Path halaman daftar berpaginasi: halaman 1 tanpa query agar tidak ada dua URL untuk isi yang sama. */
export function pathDaftar(dasar: string, halaman: number): string {
  return halaman > 1 ? `${dasar}?halaman=${halaman}` : dasar
}

/**
 * Serialisasi JSON-LD yang aman disisipkan ke `<script>`: `<` di-escape agar isi CMS
 * (mis. judul berisi `</script>`) tidak bisa menutup tag dan menyuntik HTML.
 */
export function jsonLdAman(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}

export function jsonLdNewsArticle(a: {
  judul: string
  deskripsi?: string | null
  url: string
  gambar?: string | null
  terbit?: string | null
  diubah?: string | null
  penulis?: { nama: string; url?: string } | null
  penerbit: { nama: string; url: string }
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: a.judul,
    description: a.deskripsi || undefined,
    mainEntityOfPage: a.url,
    image: a.gambar ? [a.gambar] : undefined,
    datePublished: a.terbit || undefined,
    dateModified: a.diubah || a.terbit || undefined,
    author: a.penulis
      ? { '@type': 'Person', name: a.penulis.nama, url: a.penulis.url }
      : { '@type': 'Organization', name: a.penerbit.nama, url: a.penerbit.url },
    publisher: { '@type': 'Organization', name: a.penerbit.nama, url: a.penerbit.url },
  }
}

export function jsonLdOrganisasi(o: {
  nama: string
  url: string
  deskripsi?: string | null
  sosial?: string[]
}) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${o.url}#organisasi`,
        name: o.nama,
        url: o.url,
        description: o.deskripsi || undefined,
        sameAs: o.sosial?.length ? o.sosial : undefined,
      },
      {
        '@type': 'WebSite',
        name: o.nama,
        url: o.url,
        inLanguage: 'id-ID',
        publisher: { '@id': `${o.url}#organisasi` },
      },
    ],
  }
}
