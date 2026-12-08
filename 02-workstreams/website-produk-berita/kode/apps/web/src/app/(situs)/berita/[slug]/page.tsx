import { RichText } from '@payloadcms/richtext-lexical/react'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { KartuSampul } from '@/components/KartuSampul'
import { TombolLaporkan } from '@/components/TombolLaporkan'
import type { Metadata } from 'next'
import { ambilArtikelBySlug } from '@/lib/data'
import { jsonLdAman, metaDetail, urlAbsolut, urlSampul } from '@/lib/seo'

// Konten bisa diturunkan kapan saja; jangan di-cache.
export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const artikel = await ambilArtikelBySlug(slug)
  if (!artikel) return { title: 'Berita tidak ditemukan | Biinzz' }
  return metaDetail({
    judul: artikel.judul,
    deskripsi: artikel.ringkasan,
    path: `/berita/${artikel.slug}`,
    gambar: urlSampul(artikel.sampul),
    tipe: 'article',
  })
}

export default async function DetailBerita({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const artikel = await ambilArtikelBySlug(slug)
  if (!artikel) notFound()

  const sampul = typeof artikel.sampul === 'object' && artikel.sampul?.url ? artikel.sampul : null
  const penulis = artikel.penulis
  const bisaDitautkan = !!penulis?.slug && penulis.role !== 'admin'
  const sumber = artikel.sumberUrl?.startsWith('https://') ? artikel.sumberUrl : null
  const produk = artikel.produkTerkait
  const paket = artikel.paketTerkait
  const tanggal = artikel.tanggalTerbit
    ? new Date(artikel.tanggalTerbit).toLocaleDateString('id-ID', { dateStyle: 'long', timeZone: 'Asia/Jakarta' })
    : null

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: artikel.judul,
    url: urlAbsolut(`/berita/${artikel.slug}`),
    image: urlSampul(artikel.sampul),
    datePublished: artikel.tanggalTerbit ?? undefined,
    dateModified: artikel.updatedAt,
    ...(penulis ? { author: { '@type': 'Person', name: penulis.nama } } : {}),
  }

  return (
    <article className="space-y-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdAman(jsonLd) }} />
      <header className="space-y-2">
        {artikel.jenis === 'kurasi' ? (
          <p className="inline-block rounded bg-slate-100 px-2 py-0.5 text-sm font-medium">Kurasi</p>
        ) : null}
        <h1 className="text-3xl font-bold">{artikel.judul}</h1>
        <p className="text-slate-600">
          {penulis ? (
            <>
              oleh{' '}
              {bisaDitautkan ? (
                <Link href={`/penulis/${penulis.slug}`} className="underline">
                  {penulis.nama}
                </Link>
              ) : (
                penulis.nama
              )}
            </>
          ) : null}
          {tanggal ? <span>{penulis ? ' · ' : ''}{tanggal}</span> : null}
        </p>
      </header>

      {sampul ? (
        <div className="relative aspect-video overflow-hidden rounded-lg bg-slate-100">
          <Image src={sampul.url!} alt={sampul.alt} fill priority sizes="(min-width: 1024px) 1024px, 100vw" className="object-cover" />
        </div>
      ) : null}

      {artikel.konten ? <RichText data={artikel.konten} /> : null}

      {sumber ? (
        <p>
          Sumber:{' '}
          <a href={sumber} target="_blank" rel="nofollow noopener" className="underline">
            Baca sumber asli
          </a>
        </p>
      ) : null}

      {paket ? (
        <aside className="space-y-2 rounded-lg border border-slate-200 p-4">
          <p className="font-semibold">{paket.nama}</p>
          <Link
            href={`/jasa-web/brief?paket=${paket.id}`}
            className="inline-block rounded bg-slate-900 px-4 py-2 text-white hover:bg-slate-700"
          >
            Kirim brief untuk paket ini
          </Link>
        </aside>
      ) : null}

      {produk ? (
        <section className="max-w-sm space-y-2">
          <h2 className="text-xl font-bold">Produk terkait</h2>
          <KartuSampul href={`/produk/${produk.slug}`} judul={produk.nama} sampul={produk.sampul} />
        </section>
      ) : null}

      <footer>
        <TombolLaporkan
          jenisTarget="artikel"
          idTarget={artikel.id}
          siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? process.env.TURNSTILE_SITE_KEY ?? ''}
        />
      </footer>
    </article>
  )
}
