import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { HalamanDaftar } from '@/components/berita/HalamanDaftar'
import { TautanSemuaBerita } from '@/components/berita/TautanSemuaBerita'
import { ambilTag } from '@/lib/berita/query'
import { parseHalaman } from '@/domain/editorial/paginasi'
import { pathDaftar } from '@/lib/seo'
import { judulDaftar, metadataSeo } from '@/lib/seo-situs'

interface Props {
  params: Promise<{ slug: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const tag = await ambilTag((await params).slug)
  if (!tag) return {}
  const halaman = parseHalaman((await searchParams).halaman)
  return metadataSeo({
    judul: judulDaftar(`#${tag.name}`, halaman),
    deskripsi: `Artikel dengan tag ${tag.name}.`,
    path: pathDaftar(`/tag/${tag.slug}`, halaman),
  })
}

export default async function TagPage({ params, searchParams }: Props) {
  const { slug } = await params
  const tag = await ambilTag(slug)
  if (!tag) notFound()
  const { halaman } = await searchParams
  return (
    <HalamanDaftar
      dasar={`/tag/${tag.slug}`}
      label="Tag"
      judul={`#${tag.name}`}
      where={{ tags: { contains: tag.id } }}
      halamanParam={halaman}
      kosong={<TautanSemuaBerita />}
    />
  )
}
