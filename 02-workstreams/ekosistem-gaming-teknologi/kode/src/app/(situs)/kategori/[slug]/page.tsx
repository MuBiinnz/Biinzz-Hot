import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { HalamanDaftar } from '@/components/berita/HalamanDaftar'
import { TautanSemuaBerita } from '@/components/berita/TautanSemuaBerita'
import { ambilKategori } from '@/lib/berita/query'
import { parseHalaman } from '@/domain/editorial/paginasi'
import { pathDaftar } from '@/lib/seo'
import { judulDaftar, metadataSeo } from '@/lib/seo-situs'

interface Props {
  params: Promise<{ slug: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const kategori = await ambilKategori((await params).slug)
  if (!kategori) return {}
  const halaman = parseHalaman((await searchParams).halaman)
  return metadataSeo({
    judul: judulDaftar(kategori.name, halaman),
    deskripsi: kategori.description || `Artikel kategori ${kategori.name}.`,
    path: pathDaftar(`/kategori/${kategori.slug}`, halaman),
  })
}

export default async function KategoriPage({ params, searchParams }: Props) {
  const { slug } = await params
  const kategori = await ambilKategori(slug)
  if (!kategori) notFound()
  const { halaman } = await searchParams
  return (
    <HalamanDaftar
      dasar={`/kategori/${kategori.slug}`}
      label="Kategori"
      judul={kategori.name}
      deskripsi={kategori.description}
      where={{ category: { equals: kategori.id } }}
      halamanParam={halaman}
      kosong={<TautanSemuaBerita />}
    />
  )
}
