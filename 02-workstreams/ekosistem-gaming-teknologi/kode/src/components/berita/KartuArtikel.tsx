import Image from 'next/image'
import Link from 'next/link'

import { Lencana } from '@/components/ui/Lencana'
import { gambarMedia } from '@/lib/berita/gambar'
import type { ArtikelKartu } from '@/lib/berita/query'
import { formatTanggal } from '@/lib/tanggal'

/** Kartu artikel untuk daftar. Seluruh kartu bisa diklik lewat tautan judul. */
export function KartuArtikel({
  artikel,
  tingkatJudul: Judul = 'h2',
}: {
  artikel: ArtikelKartu
  /** h2 di halaman daftar, h3 bila kartu berada di bawah bagian ber-H2 (mis. artikel terkait). */
  tingkatJudul?: 'h2' | 'h3'
}) {
  const gambar = gambarMedia(artikel.featuredImage, 'w800')
  const kategori = typeof artikel.category === 'object' ? artikel.category : null
  const tanggal = formatTanggal(artikel.publishedAt)

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-sm border border-garis bg-permukaan transition-colors hover:border-garis-kontrol">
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
        // Tanpa gambar: blok dekoratif agar tinggi kartu dalam satu baris tetap seragam.
        <div
          aria-hidden="true"
          className="sudut-hud relative flex aspect-video w-full items-end border-b border-garis bg-latar p-5"
        >
          <span className="font-display text-2xl leading-tight font-bold text-teks-redup">
            {kategori?.name ?? 'Berita'}
          </span>
        </div>
      )}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          {kategori && (
            <span className="font-display font-semibold text-aksen-teks">{kategori.name}</span>
          )}
          {artikel.sponsored && <Lencana nada="aksen">Konten Bersponsor</Lencana>}
        </div>
        <Judul className="mt-2 text-xl leading-snug font-bold">
          <Link
            href={`/berita/${artikel.slug}`}
            className="after:absolute after:inset-0 group-hover:underline"
          >
            {artikel.title}
          </Link>
        </Judul>
        {artikel.excerpt && <p className="mt-2 line-clamp-3 text-teks-redup">{artikel.excerpt}</p>}
        <p className="mt-auto pt-4 text-sm text-teks-redup">
          {tanggal && <time dateTime={artikel.publishedAt ?? undefined}>{tanggal}</time>}
          {tanggal && artikel.readingTime ? ' · ' : null}
          {artikel.readingTime ? `${artikel.readingTime} menit baca` : null}
        </p>
      </div>
    </article>
  )
}
