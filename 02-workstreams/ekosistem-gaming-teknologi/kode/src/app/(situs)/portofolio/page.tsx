import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'

import { gambarMedia } from '@/lib/berita/gambar'
import { daftarPortofolio } from '@/lib/perusahaan/query'
import { metadataSeo } from '@/lib/seo-situs'

export const generateMetadata = (): Promise<Metadata> =>
  metadataSeo({
    judul: 'Portofolio',
    deskripsi: 'Proyek website dan aplikasi yang sudah kami kerjakan.',
    path: '/portofolio',
  })

export default async function PortofolioPage() {
  const proyek = await daftarPortofolio()
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <header className="max-w-3xl">
        <h1 className="text-4xl font-bold sm:text-5xl">Portofolio</h1>
        <p className="mt-4 text-lg text-teks-redup">Proyek yang sudah kami kerjakan.</p>
      </header>

      {proyek.length === 0 ? (
        <p className="mt-10 rounded-sm border border-dashed border-garis-kontrol p-8 text-lg font-semibold">
          Portofolio sedang disiapkan.
        </p>
      ) : (
        <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {proyek.map((p) => {
            const gambar = gambarMedia(p.images?.[0], 'w800')
            return (
              <li
                key={p.id}
                className="group relative flex flex-col overflow-hidden rounded-sm border border-garis bg-permukaan transition-colors hover:border-garis-kontrol"
              >
                {gambar ? (
                  <Image
                    src={gambar.url}
                    alt={gambar.alt}
                    width={gambar.width}
                    height={gambar.height}
                    sizes="(min-width: 1024px) 368px, (min-width: 640px) 50vw, 100vw"
                    className="aspect-video w-full object-cover"
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="sudut-hud relative flex aspect-video items-end border-b border-garis bg-latar p-5 font-display text-2xl font-bold text-teks-redup"
                  >
                    {p.category ?? 'Proyek'}
                  </div>
                )}
                <div className="flex flex-1 flex-col p-5">
                  {p.category && (
                    <p className="font-display text-sm font-semibold text-aksen-teks">
                      {p.category}
                    </p>
                  )}
                  <h2 className="mt-1 text-xl font-bold">
                    <Link
                      href={`/portofolio/${p.slug}`}
                      className="after:absolute after:inset-0 group-hover:underline"
                    >
                      {p.title}
                    </Link>
                  </h2>
                  <p className="mt-2 line-clamp-3 text-teks-redup">{p.description}</p>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
