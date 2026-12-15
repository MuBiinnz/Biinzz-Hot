import type { Metadata } from 'next'

import { FormCari } from '@/components/berita/FormCari'
import { HalamanDaftar } from '@/components/berita/HalamanDaftar'
import { TautanSemuaBerita } from '@/components/berita/TautanSemuaBerita'
import { normalisasiKueri, PANJANG_MIN_KUERI, whereCari } from '@/domain/editorial/cari'

interface Props {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const kueri = normalisasiKueri((await searchParams).q)
  return {
    title: kueri ? `Hasil pencarian "${kueri}"` : 'Cari berita',
    // Halaman hasil pencarian tidak diindeks (konten tipis/duplikat).
    robots: { index: false, follow: true },
  }
}

export default async function CariPage({ searchParams }: Props) {
  const { q, halaman } = await searchParams
  const kueri = normalisasiKueri(q)

  if (!kueri) {
    const isian = typeof q === 'string' ? q.trim() : ''
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <h1 className="text-4xl font-bold sm:text-5xl">Cari berita</h1>
        <p className="mt-4 text-lg text-teks-redup">
          Cari artikel berdasarkan judul atau ringkasannya.
        </p>
        <FormCari kueri={isian} />
        {isian && (
          <p className="mt-4 font-semibold" role="status">
            Ketik minimal {PANJANG_MIN_KUERI} huruf.
          </p>
        )}
      </div>
    )
  }

  return (
    <HalamanDaftar
      dasar={`/cari?q=${encodeURIComponent(kueri)}`}
      label="Pencarian"
      judul={`Hasil untuk "${kueri}"`}
      where={whereCari(kueri)}
      halamanParam={halaman}
      sebelumDaftar={<FormCari kueri={kueri} />}
      tanpaCache
      pesanKosong={`Tidak ada artikel yang cocok dengan "${kueri}".`}
      kosong={
        <>
          <p>Coba kata kunci lain yang lebih umum.</p>
          <p className="mt-2">
            <TautanSemuaBerita />
          </p>
        </>
      }
    />
  )
}
