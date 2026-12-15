import { notFound } from 'next/navigation'
import type { ReactNode } from 'react'
import type { Where } from 'payload'

import { parseHalaman } from '@/domain/editorial/paginasi'
import { ambilDaftarArtikel, ambilDaftarArtikelLangsung } from '@/lib/berita/query'

import { KartuArtikel } from './KartuArtikel'
import { Paginasi } from './Paginasi'

interface Props {
  dasar: string
  judul: ReactNode
  deskripsi?: string | null
  label?: string
  where?: Where
  halamanParam: string | string[] | undefined
  /** Isi state kosong, mis. tautan kembali ke semua berita. */
  kosong?: ReactNode
  /** Judul state kosong; bawaan untuk daftar berita. */
  pesanKosong?: string
  /** Konten di antara header dan daftar, mis. form pencarian. */
  sebelumDaftar?: ReactNode
  /** Lewati data cache (pencarian: kombinasi kueri tak terbatas). */
  tanpaCache?: boolean
}

/** Kerangka bersama /berita, /kategori, /tag, /penulis, dan /cari. */
export async function HalamanDaftar({
  dasar,
  judul,
  deskripsi,
  label,
  where,
  halamanParam,
  kosong,
  pesanKosong = 'Belum ada artikel yang terbit di sini.',
  sebelumDaftar,
  tanpaCache = false,
}: Props) {
  const halaman = parseHalaman(halamanParam)
  const ambil = tanpaCache ? ambilDaftarArtikelLangsung : ambilDaftarArtikel
  const hasil = await ambil({ halaman, where })
  // Halaman di luar rentang adalah URL yang tidak ada.
  if (halaman > 1 && halaman > hasil.totalHalaman) notFound()

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <header className="max-w-3xl">
        {label && <p className="font-display font-semibold text-aksen-teks">{label}</p>}
        <h1 className="mt-1 text-4xl font-bold break-words sm:text-5xl">{judul}</h1>
        {deskripsi && <p className="mt-4 text-lg text-teks-redup">{deskripsi}</p>}
      </header>

      {sebelumDaftar}

      {hasil.artikel.length === 0 ? (
        <div className="mt-10 rounded-sm border border-dashed border-garis-kontrol p-8">
          <p className="text-lg font-semibold">{pesanKosong}</p>
          {kosong && <div className="mt-3 text-teks-redup">{kosong}</div>}
        </div>
      ) : (
        <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {hasil.artikel.map((a) => (
            <li key={a.id} className="flex">
              <KartuArtikel artikel={a} />
            </li>
          ))}
        </ul>
      )}

      <Paginasi dasar={dasar} halaman={hasil.halaman} totalHalaman={hasil.totalHalaman} />
    </div>
  )
}
