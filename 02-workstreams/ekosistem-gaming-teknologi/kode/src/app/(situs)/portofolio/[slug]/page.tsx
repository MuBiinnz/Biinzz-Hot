import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { gambarMedia } from '@/lib/berita/gambar'
import { ambilPortofolio } from '@/lib/perusahaan/query'
import { metadataSeo } from '@/lib/seo-situs'
import { hrefAman } from '@/lib/url'

interface Props {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await ambilPortofolio((await params).slug)
  return p
    ? metadataSeo({
        judul: p.title,
        deskripsi: p.description.slice(0, 160),
        path: `/portofolio/${p.slug}`,
        gambar: gambarMedia(p.images?.[0], 'w1200'),
      })
    : {}
}

export default async function PortofolioDetailPage({ params }: Props) {
  const p = await ambilPortofolio((await params).slug)
  if (!p) notFound()
  const gambar = (p.images ?? [])
    .map((m) => gambarMedia(m, 'w1200'))
    .filter((g): g is NonNullable<typeof g> => !!g)
  const tautan = hrefAman(p.url)

  return (
    <article className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
      <Link
        href="/portofolio"
        className="font-display font-semibold text-aksen-teks hover:underline"
      >
        Portofolio
      </Link>
      <h1 className="mt-2 text-4xl font-bold sm:text-5xl">{p.title}</h1>
      {p.category && <p className="mt-2 text-teks-redup">{p.category}</p>}
      <p className="mt-6 max-w-3xl text-lg whitespace-pre-line">{p.description}</p>
      {tautan && (
        <p className="mt-6">
          <a
            href={tautan}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center font-semibold text-aksen-teks underline underline-offset-4"
          >
            Kunjungi proyek
            <span className="sr-only"> (tab baru)</span>
          </a>
        </p>
      )}
      {gambar.length > 0 && (
        <ul className="mt-10 grid gap-5 sm:grid-cols-2">
          {gambar.map((g, i) => (
            <li key={g.url} className={i === 0 ? 'sm:col-span-2' : undefined}>
              <Image
                src={g.url}
                alt={g.alt}
                width={g.width}
                height={g.height}
                sizes={
                  i === 0 ? '(min-width: 1024px) 976px, 100vw' : '(min-width: 640px) 50vw, 100vw'
                }
                priority={i === 0}
                className="w-full rounded-sm"
              />
            </li>
          ))}
        </ul>
      )}
    </article>
  )
}
