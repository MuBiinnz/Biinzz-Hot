import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { HalamanDaftar } from '@/components/berita/HalamanDaftar'
import { TautanSemuaBerita } from '@/components/berita/TautanSemuaBerita'
import { ambilKategori } from '@/lib/berita/query'

interface Props {
  params: Promise<{ slug: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const kategori = await ambilKategori((await params).slug)
  if (!kategori) return {}
  return {
    title: kategori.name,
    description: kategori.description || `Artikel kategori ${kategori.name}.`,
  }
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
