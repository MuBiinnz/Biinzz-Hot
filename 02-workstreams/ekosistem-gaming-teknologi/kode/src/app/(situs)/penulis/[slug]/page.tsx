import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { HalamanDaftar } from '@/components/berita/HalamanDaftar'
import { ambilPenulisDariSlug } from '@/lib/berita/query'

interface Props {
  params: Promise<{ slug: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const penulis = await ambilPenulisDariSlug((await params).slug)
  if (!penulis) return {}
  return { title: penulis.name, description: penulis.bio || `Artikel oleh ${penulis.name}.` }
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
