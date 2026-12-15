import type { Metadata } from 'next'
import Link from 'next/link'

import { FormLead } from '@/components/lead/FormLead'
import { getEnv } from '@/lib/env'
import { kirimPasangIklan } from '@/lib/lead/aksi'
import { halamanTerbit } from '@/lib/perusahaan/query'
import { metadataSeo } from '@/lib/seo-situs'

export const generateMetadata = (): Promise<Metadata> =>
  metadataSeo({
    judul: 'Pasang Iklan',
    deskripsi: 'Pasang iklan di portal berita gaming dan teknologi.',
    path: '/pasang-iklan',
  })

// Format slot iklan mengikuti TDD §4.1 (ad-creatives.format).
const FORMAT = [
  ['Banner', 'Ditampilkan di bagian atas halaman.'],
  ['Sidebar', 'Di samping isi artikel pada layar lebar.'],
  ['Dalam artikel', 'Di tengah isi artikel, ditandai jelas sebagai iklan.'],
  ['Konten bersponsor', 'Artikel dengan label "Konten Bersponsor" yang selalu tampil.'],
] as const

export default async function PasangIklanPage() {
  const terbit = await halamanTerbit()
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <header className="max-w-3xl">
        <h1 className="text-4xl font-bold sm:text-5xl">Pasang Iklan</h1>
        <p className="mt-4 text-lg text-teks-redup">
          Jangkau pembaca berita gaming dan teknologi. Paket dan jadwal tayang dibahas langsung
          dengan tim kami.
        </p>
      </header>

      <section aria-labelledby="judul-format" className="mt-10">
        <h2 id="judul-format" className="text-2xl font-bold">
          Format yang tersedia
        </h2>
        <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FORMAT.map(([nama, ket]) => (
            <li key={nama} className="rounded-sm border border-garis bg-permukaan p-5">
              <h3 className="font-bold">{nama}</h3>
              <p className="mt-1 text-teks-redup">{ket}</p>
            </li>
          ))}
        </ul>
        {terbit.has('kebijakan-iklan') && (
          <p className="mt-4">
            <Link href="/kebijakan-iklan" className="text-aksen-teks underline underline-offset-4">
              Baca kebijakan iklan
            </Link>
          </p>
        )}
      </section>

      <section aria-labelledby="judul-form-iklan" className="mt-12 max-w-3xl">
        <h2 id="judul-form-iklan" className="text-2xl font-bold">
          Ajukan permintaan
        </h2>
        <div className="mt-6">
          <FormLead
            aksi={kirimPasangIklan}
            labelPesan="Ceritakan kebutuhan iklanmu"
            petunjukPesan="Mis. produk yang diiklankan, format yang diminati, dan periode tayang. Minimal 20 karakter."
            labelKirim="Kirim permintaan"
            turnstileSiteKey={getEnv().TURNSTILE_SITE_KEY}
            privasiTerbit={terbit.has('kebijakan-privasi')}
          />
        </div>
      </section>
    </div>
  )
}
