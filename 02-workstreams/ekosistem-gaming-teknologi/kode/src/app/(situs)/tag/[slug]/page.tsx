import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { HalamanDaftar } from '@/components/berita/HalamanDaftar'
import { TautanSemuaBerita } from '@/components/berita/TautanSemuaBerita'
import { ambilTag } from '@/lib/berita/query'

interface Props {
  params: Promise<{ slug: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const tag = await ambilTag((await params).slug)
  if (!tag) return {}
  return { title: `#${tag.name}`, description: `Artikel dengan tag ${tag.name}.` }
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
