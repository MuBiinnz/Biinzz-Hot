import type { Metadata } from 'next'

import { HalamanDaftar } from '@/components/berita/HalamanDaftar'
import { parseHalaman } from '@/domain/editorial/paginasi'
import { pathDaftar } from '@/lib/seo'
import { judulDaftar, metadataSeo } from '@/lib/seo-situs'

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}): Promise<Metadata> {
  const halaman = parseHalaman((await searchParams).halaman)
  return metadataSeo({
    judul: judulDaftar('Berita', halaman),
    deskripsi: 'Berita gaming dan teknologi terbaru.',
    path: pathDaftar('/berita', halaman),
  })
}

export default async function BeritaPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { halaman } = await searchParams
  return (
    <HalamanDaftar
      dasar="/berita"
      judul="Berita"
      deskripsi="Berita gaming dan teknologi terbaru."
      halamanParam={halaman}
    />
  )
}
