import type { Metadata } from 'next'
import Link from 'next/link'

import { daftarLayanan } from '@/lib/perusahaan/query'

export const metadata: Metadata = {
  title: 'Layanan',
  description: 'Jasa pembuatan website, portal berita, toko online, web app, dan aplikasi mobile.',
}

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
            <li
              key={l.id}
              className="group relative flex flex-col rounded-sm border border-garis bg-permukaan p-6 transition-colors hover:border-garis-kontrol"
            >
              <span
                aria-hidden="true"
                className="potongan-hud inline-flex size-11 items-center justify-center bg-aksen font-display text-lg font-bold text-di-aksen"
              >
                {String(i + 1).padStart(2, '0')}
              </span>
              <h2 className="mt-4 text-xl font-bold">
                <Link
                  href={`/layanan/${l.slug}`}
                  className="after:absolute after:inset-0 group-hover:underline"
                >
                  {l.title}
                </Link>
              </h2>
              <p className="mt-2 text-teks-redup">{l.summary}</p>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
