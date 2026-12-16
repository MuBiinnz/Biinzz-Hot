import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { JsonLd } from '@/components/seo/JsonLd'
import { ambilPengaturanSitus } from '@/lib/pengaturan-situs'
import { jsonLdNewsArticle } from '@/lib/seo'
import { metadataSeo, urlSitus } from '@/lib/seo-situs'

import { IsiArtikel } from '@/components/berita/IsiArtikel'
import { KotakIklan, SlotIklan } from '@/components/iklan/SlotIklan'
import { KartuArtikel } from '@/components/berita/KartuArtikel'
import { Lencana } from '@/components/ui/Lencana'
import { gambarMedia } from '@/lib/berita/gambar'
import { ambilArtikel, ambilArtikelTerkait, ambilPenulisPublik } from '@/lib/berita/query'
import { ambilIklanSlot } from '@/lib/iklan/tayang'
import { formatTanggal } from '@/lib/tanggal'
import { hrefAman } from '@/lib/url'

interface Props {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const artikel = await ambilArtikel((await params).slug)
  if (!artikel) return {}
  return metadataSeo({
    judul: artikel.seo?.title || artikel.title,
    deskripsi: artikel.seo?.description || artikel.excerpt,
    path: `/berita/${artikel.slug}`,
    canonical: artikel.seo?.canonical,
    gambar:
      gambarMedia(artikel.seo?.ogImage, 'w1200') ?? gambarMedia(artikel.featuredImage, 'w1200'),
    tipe: 'article',
    terbit: artikel.publishedAt,
    diubah: artikel.updatedAt,
  })
}

export default async function ArtikelPage({ params }: Props) {
  const artikel = await ambilArtikel((await params).slug)
  if (!artikel) notFound()

  const [penulis, terkait, iklanSamping] = await Promise.all([
    ambilPenulisPublik(artikel.author),
    ambilArtikelTerkait(artikel),
    ambilIklanSlot('artikel-sidebar'),
  ])
  const kategori = typeof artikel.category === 'object' ? artikel.category : null
  const tags = (artikel.tags ?? []).filter((t) => typeof t === 'object')
  const gambar = gambarMedia(artikel.featuredImage, 'w1200')
  const tanggal = formatTanggal(artikel.publishedAt)
  const sumber = (artikel.sources ?? [])
    .map((s) => ({ label: s.label, href: hrefAman(s.url) }))
    .filter((s): s is { label: string; href: string } => !!s.href)

  const { siteName } = await ambilPengaturanSitus()
  const jsonLd = jsonLdNewsArticle({
    judul: artikel.title,
    deskripsi: artikel.excerpt,
    url: urlSitus(`/berita/${artikel.slug}`),
    gambar: gambar ? urlSitus(gambar.url) : null,
    terbit: artikel.publishedAt,
    diubah: artikel.updatedAt,
    penulis: penulis
      ? {
          nama: penulis.name,
          url: penulis.slugPenulis ? urlSitus(`/penulis/${penulis.slugPenulis}`) : undefined,
        }
      : null,
    penerbit: { nama: siteName, url: urlSitus('/') },
  })

  const konten = (
    <>
      <header className="mx-auto max-w-3xl">
        <div className="flex flex-wrap items-center gap-3">
          {kategori && (
            <Link
              href={`/kategori/${kategori.slug}`}
              className="font-display font-semibold text-aksen-teks hover:underline"
            >
              {kategori.name}
            </Link>
          )}
          {artikel.sponsored && <Lencana nada="aksen">Konten Bersponsor</Lencana>}
        </div>
        <h1 className="mt-3 text-3xl leading-tight font-bold sm:text-5xl">{artikel.title}</h1>
        {artikel.excerpt && <p className="mt-4 text-lg text-teks-redup">{artikel.excerpt}</p>}
        <p className="mt-5 text-sm text-teks-redup">
          {penulis?.slugPenulis && (
            <>
              Oleh{' '}
              <Link
                href={`/penulis/${penulis.slugPenulis}`}
                className="font-semibold text-teks hover:underline"
              >
                {penulis.name}
              </Link>
              {(tanggal || artikel.readingTime) && ' · '}
            </>
          )}
          {tanggal && <time dateTime={artikel.publishedAt ?? undefined}>{tanggal}</time>}
          {tanggal && artikel.readingTime ? ' · ' : null}
          {artikel.readingTime ? `${artikel.readingTime} menit baca` : null}
        </p>
      </header>

      {gambar && (
        <Image
          src={gambar.url}
          alt={gambar.alt}
          width={gambar.width}
          height={gambar.height}
          sizes="(min-width: 1152px) 1104px, 100vw"
          preload
          className="mx-auto mt-8 w-full max-w-5xl rounded-sm"
        />
      )}

      <div className="mx-auto mt-8 max-w-3xl">
        {artikel.body && (
          <IsiArtikel
            data={artikel.body as unknown as SerializedEditorState}
            sponsored={!!artikel.sponsored}
          />
        )}

        <SlotIklan kunci="artikel-tengah" className="mt-10" />

        {sumber.length > 0 && (
          <section aria-labelledby="judul-sumber" className="mt-10 border-t border-garis pt-6">
            <h2 id="judul-sumber" className="text-lg font-bold">
              Sumber
            </h2>
            <ul className="mt-3 list-disc space-y-1 pl-5">
              {sumber.map((s) => (
                <li key={s.href}>
                  <a
                    href={s.href}
                    rel="noopener noreferrer nofollow"
                    className="text-aksen-teks underline underline-offset-4"
                  >
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        {tags.length > 0 && (
          <ul aria-label="Tag" className="mt-8 flex flex-wrap gap-2">
            {tags.map((t) => (
              <li key={t.id}>
                <Link
                  href={`/tag/${t.slug}`}
                  className="inline-flex min-h-11 items-center rounded-sm border border-garis-kontrol px-3 text-sm font-semibold hover:border-teks"
                >
                  #{t.name}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  )

  return (
    <article className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <JsonLd data={jsonLd} />
      {iklanSamping ? (
        // Dengan iklan samping: seluruh artikel menjadi kolom kiri agar judul dan isi tetap sejajar.
        <div className="lg:flex lg:items-start lg:gap-12">
          <div className="min-w-0 lg:flex-1">{konten}</div>
          <KotakIklan
            iklan={iklanSamping}
            className="mt-10 lg:sticky lg:top-24 lg:mt-0 lg:w-[300px] lg:shrink-0"
          />
        </div>
      ) : (
        konten
      )}

      {terkait.length > 0 && (
        <section aria-labelledby="judul-terkait" className="mt-16 border-t border-garis pt-10">
          <h2 id="judul-terkait" className="text-2xl font-bold">
            Artikel terkait
          </h2>
          <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {terkait.map((a) => (
              <li key={a.id} className="flex">
                <KartuArtikel artikel={a} tingkatJudul="h3" />
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  )
}
