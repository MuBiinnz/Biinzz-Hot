import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { IsiArtikel } from '@/components/berita/IsiArtikel'
import { Tombol } from '@/components/ui/Tombol'
import { ambilPengaturanSitus } from '@/lib/pengaturan-situs'
import { ambilLayanan } from '@/lib/perusahaan/query'

interface Props {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const l = await ambilLayanan((await params).slug)
  return l ? { title: l.title, description: l.summary } : {}
}

export default async function LayananDetailPage({ params }: Props) {
  const [l, { kontak }] = await Promise.all([
    ambilLayanan((await params).slug),
    ambilPengaturanSitus(),
  ])
  if (!l) notFound()
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <Link href="/layanan" className="font-display font-semibold text-aksen-teks hover:underline">
        Layanan
      </Link>
      <h1 className="mt-2 text-4xl font-bold sm:text-5xl">{l.title}</h1>
      <p className="mt-4 text-lg text-teks-redup">{l.summary}</p>
      {l.body && (
        <div className="mt-8">
          <IsiArtikel data={l.body as unknown as SerializedEditorState} />
        </div>
      )}
      {kontak?.email && (
        <div className="mt-10 border-t border-garis pt-8">
          <Tombol
            href={`mailto:${kontak.email}?subject=${encodeURIComponent(`Tanya: ${l.title}`)}`}
          >
            Diskusikan proyek {l.title}
          </Tombol>
        </div>
      )}
    </article>
  )
}
