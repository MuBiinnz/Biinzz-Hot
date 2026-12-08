import type { Media } from '@/payload-types'

export const urlSitus = (): string => (process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000').replace(/\/+$/, '')

export const urlAbsolut = (path: string): string => (/^https?:\/\//.test(path) ? path : `${urlSitus()}${path}`)

export const urlSampul = (sampul: Media | number | null | undefined): string | undefined =>
  typeof sampul === 'object' && sampul?.url ? urlAbsolut(sampul.url) : undefined

// `<` di-escape agar teks pengguna (mis. "</script>") tidak bisa menutup tag script.
export const jsonLdAman = (data: unknown): string => JSON.stringify(data).replace(/</g, '\\u003c')

export const metaDetail = (opsi: { judul: string; deskripsi?: string | null; path: string; gambar?: string; tipe?: 'article' | 'website' }) => ({
  title: `${opsi.judul} | Biinzz`,
  description: opsi.deskripsi || undefined,
  alternates: { canonical: urlAbsolut(opsi.path) },
  openGraph: {
    title: opsi.judul,
    description: opsi.deskripsi || undefined,
    url: urlAbsolut(opsi.path),
    type: opsi.tipe ?? 'website',
    ...(opsi.gambar ? { images: [{ url: opsi.gambar }] } : {}),
  },
})
