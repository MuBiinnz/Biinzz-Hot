import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { IsiArtikel } from '@/components/berita/IsiArtikel'
import type { SlugHalaman } from '@/lib/perusahaan/halaman'
import { ambilHalaman } from '@/lib/perusahaan/query'
import { formatTanggal } from '@/lib/tanggal'
import { metadataSeo } from '@/lib/seo-situs'

export async function metadataHalaman(slug: SlugHalaman): Promise<Metadata> {
  const h = await ambilHalaman(slug)
  if (!h) return {}
  return metadataSeo({
    judul: h.seo?.title || h.title,
    deskripsi: h.seo?.description,
    path: `/${slug}`,
  })
}

/** Halaman statis dari koleksi `pages`. Belum terbit = 404 (isi legal ditulis pemilik). */
export async function HalamanCMS({ slug }: { slug: SlugHalaman }) {
  const h = await ambilHalaman(slug)
  if (!h) notFound()
  const diperbarui = formatTanggal(h.updatedAt)
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <h1 className="text-4xl font-bold sm:text-5xl">{h.title}</h1>
      {diperbarui && (
        <p className="mt-3 text-sm text-teks-redup">
          Diperbarui <time dateTime={h.updatedAt}>{diperbarui}</time>
        </p>
      )}
      {h.body && (
        <div className="mt-8">
          <IsiArtikel data={h.body as unknown as SerializedEditorState} />
        </div>
      )}
    </article>
  )
}
