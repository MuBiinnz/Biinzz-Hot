import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { HalamanDaftar } from '@/components/berita/HalamanDaftar'
import { gambarMedia } from '@/lib/berita/gambar'
import { ambilPenulisDariSlug } from '@/lib/berita/query'
import { parseHalaman } from '@/domain/editorial/paginasi'
import { pathDaftar } from '@/lib/seo'
import { judulDaftar, metadataSeo } from '@/lib/seo-situs'

interface Props {
  params: Promise<{ slug: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const penulis = await ambilPenulisDariSlug((await params).slug)
  if (!penulis) return {}
  const halaman = parseHalaman((await searchParams).halaman)
  return metadataSeo({
    judul: judulDaftar(penulis.name, halaman),
    deskripsi: penulis.bio || `Artikel oleh ${penulis.name}.`,
    path: pathDaftar(`/penulis/${penulis.slugPenulis}`, halaman),
    gambar: gambarMedia(penulis.avatar, 'w400'),
  })
}

export default async function PenulisPage({ params, searchParams }: Props) {
  const { slug } = await params
  const penulis = await ambilPenulisDariSlug(slug)
  if (!penulis) notFound()
  const { halaman } = await searchParams
  return (
    <HalamanDaftar
      dasar={`/penulis/${penulis.slugPenulis}`}
      label="Penulis"
      judul={penulis.name}
      deskripsi={penulis.bio}
      where={{ author: { equals: penulis.id } }}
      halamanParam={halaman}
    />
  )
}
