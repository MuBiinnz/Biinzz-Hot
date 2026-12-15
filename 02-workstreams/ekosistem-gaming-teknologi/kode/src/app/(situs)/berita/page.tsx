import type { Metadata } from 'next'

import { HalamanDaftar } from '@/components/berita/HalamanDaftar'

export const metadata: Metadata = {
  title: 'Berita',
  description: 'Berita gaming dan teknologi terbaru.',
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
