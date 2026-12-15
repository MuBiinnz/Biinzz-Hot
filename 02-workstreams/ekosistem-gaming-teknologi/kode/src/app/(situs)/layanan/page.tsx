import type { Metadata } from 'next'

import { KartuLayanan } from '@/components/perusahaan/KartuLayanan'
import { daftarLayanan } from '@/lib/perusahaan/query'
import { metadataSeo } from '@/lib/seo-situs'

export const generateMetadata = (): Promise<Metadata> =>
  metadataSeo({
    judul: 'Layanan',
    deskripsi: 'Jasa pembuatan website, portal berita, toko online, web app, dan aplikasi mobile.',
    path: '/layanan',
  })

export default async function LayananPage() {
  const layanan = await daftarLayanan()
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <header className="max-w-3xl">
        <h1 className="text-4xl font-bold sm:text-5xl">Layanan</h1>
        <p className="mt-4 text-lg text-teks-redup">
          Kami membangun website dan aplikasi, dari profil perusahaan sampai produk digital.
        </p>
      </header>

      {layanan.length === 0 ? (
        <p className="mt-10 rounded-sm border border-dashed border-garis-kontrol p-8 text-lg font-semibold">
          Daftar layanan sedang disiapkan.
        </p>
      ) : (
        <ol className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {layanan.map((l, i) => (
            <li key={l.id}>
              <KartuLayanan layanan={l} nomor={i + 1} />
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
