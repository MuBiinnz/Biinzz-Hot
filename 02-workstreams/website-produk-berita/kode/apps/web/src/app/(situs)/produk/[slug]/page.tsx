import { KontenAman } from '@/components/KontenAman'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { DemoGame } from '@/components/DemoGame'
import { Showcase } from '@/components/showcase/Showcase'
import { TombolLaporkan } from '@/components/TombolLaporkan'
import type { Metadata } from 'next'
import { ambilProdukBySlug } from '@/lib/data'
import { jsonLdAman, metaDetail, urlAbsolut, urlSampul } from '@/lib/seo'
import { adalahUrlDemo, idYoutube } from '@/lib/validasi'
import type { Media } from '@/payload-types'

// Konten bisa diturunkan kapan saja; jangan di-cache.
export const dynamic = 'force-dynamic'

const LABEL_PLATFORM = {
  'play-store': 'Play Store',
  'app-store': 'App Store',
  steam: 'Steam',
  'itch-io': 'itch.io',
  lainnya: 'Toko lain',
} as const

const gambarMedia = (m: Media | number): Media | null => (typeof m === 'object' && m.url ? m : null)

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const produk = await ambilProdukBySlug(slug)
  if (!produk) return { title: 'Produk tidak ditemukan | Biinzz' }
  return metaDetail({
    judul: produk.nama,
    deskripsi: produk.spesifikasi?.map((s) => `${s.label}: ${s.nilai}`).join(', '),
    path: `/produk/${produk.slug}`,
    gambar: urlSampul(produk.sampul),
  })
}

export default async function DetailProduk({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const produk = await ambilProdukBySlug(slug)
  if (!produk) notFound()

  const tautan = (produk.tautanToko ?? []).filter((t) => t.url.startsWith('https://'))
  const utama = tautan.find((t) => t.platform === 'play-store') ?? tautan[0]
  const lainnya = tautan.filter((t) => t !== utama)
  const sampul = gambarMedia(produk.sampul)
  const model = typeof produk.model3d === 'object' && produk.model3d?.url ? produk.model3d : null
  const idTrailer = produk.trailerUrl ? idYoutube(produk.trailerUrl) : null
  const demoSah = !!produk.demoUrl && adalahUrlDemo(produk.demoUrl, process.env.DEMO_ORIGIN)
  const dev = produk.pemilik
  const adalahGame = typeof produk.jenis === 'object' && produk.jenis?.slug === 'game'
  const jsonLd = adalahGame
    ? {
        '@context': 'https://schema.org',
        '@type': 'VideoGame',
        name: produk.nama,
        url: urlAbsolut(`/produk/${produk.slug}`),
        image: urlSampul(produk.sampul),
        ...(dev ? { author: { '@type': 'Organization', name: dev.namaStudio || dev.nama } } : {}),
      }
    : null
  const kelasTautan = 'inline-flex min-h-11 items-center rounded px-4 py-2 font-medium'

  return (
    <article className="space-y-8">
      {jsonLd ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdAman(jsonLd) }} /> : null}
      <header className="space-y-2">
        <h1 className="text-3xl font-bold">{produk.nama}</h1>
        {dev?.slug ? (
          <p className="text-teks-2">
            oleh{' '}
            <Link href={`/developer/${dev.slug}`} className="underline">
              {dev.namaStudio || dev.nama}
            </Link>
          </p>
        ) : null}
      </header>

      {model ? (
        <div className="relative aspect-video overflow-hidden rounded-lg bg-permukaan">
          <Showcase
            modelUrl={model.url!}
            label={model.alt || `Model 3D ${produk.nama}`}
            redupkanPoster
            poster={
              sampul ? (
                <Image src={sampul.url!} alt={sampul.alt} fill priority sizes="(min-width: 1024px) 1024px, 100vw" className="object-cover" />
              ) : null
            }
          />
        </div>
      ) : sampul ? (
        <div className="relative aspect-video overflow-hidden rounded-lg bg-permukaan">
          <Image src={sampul.url!} alt={sampul.alt} fill priority sizes="(min-width: 1024px) 1024px, 100vw" className="object-cover" />
        </div>
      ) : null}

      {utama ? (
        <div className="space-y-3">
          <a
            href={utama.url}
            target="_blank"
            rel="noopener noreferrer"
            className={`${kelasTautan} bg-gamer text-latar`}
          >
            {utama.platform === 'play-store'
              ? 'Main / Download di Play Store'
              : `Lihat di ${LABEL_PLATFORM[utama.platform]}`}
          </a>
          {lainnya.length > 0 ? (
            <ul className="flex flex-wrap gap-2">
              {lainnya.map((t) => (
                <li key={t.id ?? t.url}>
                  <a
                    href={t.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${kelasTautan} border border-kontrol text-sm`}
                  >
                    Lihat di {LABEL_PLATFORM[t.platform]}
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      {demoSah ? <DemoGame url={produk.demoUrl!} judul={produk.nama} /> : null}

      {idTrailer ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${idTrailer}`}
          title={`Trailer ${produk.nama}`}
          loading="lazy"
          allow="fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="aspect-video w-full rounded-lg"
        />
      ) : null}

      {produk.deskripsi ? <KontenAman data={produk.deskripsi} /> : null}

      {produk.spesifikasi && produk.spesifikasi.length > 0 ? (
        <section className="space-y-2">
          <h2 className="text-xl font-bold">Spesifikasi</h2>
          <dl className="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-1">
            {produk.spesifikasi.map((s) => (
              <div key={s.id ?? s.label} className="contents">
                <dt className="text-teks-2">{s.label}</dt>
                <dd>{s.nilai}</dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}

      {produk.galeri && produk.galeri.length > 0 ? (
        <section className="space-y-2">
          <h2 className="text-xl font-bold">Galeri</h2>
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
            {produk.galeri.map((g) => {
              const m = gambarMedia(g.gambar)
              return m ? (
                <div key={g.id ?? m.id} className="relative aspect-video overflow-hidden rounded bg-permukaan">
                  <Image src={m.url!} alt={m.alt} fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover" />
                </div>
              ) : null
            })}
          </div>
        </section>
      ) : null}

      <footer>
        <TombolLaporkan
          jenisTarget="produk"
          idTarget={produk.id}
          siteKey={process.env.TURNSTILE_SITE_KEY ?? ''}
        />
      </footer>
    </article>
  )
}
