import Image from 'next/image'
import { notFound } from 'next/navigation'
import { KartuSampul } from '@/components/KartuSampul'
import { ambilPenulisBySlug } from '@/lib/data'

// Konten bisa diturunkan kapan saja; jangan di-cache.
export const dynamic = 'force-dynamic'

export default async function HalamanPenulis({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const hasil = await ambilPenulisBySlug(slug)
  if (!hasil) notFound()
  const { penulis, artikel } = hasil
  const foto = typeof penulis.foto === 'object' && penulis.foto?.url ? penulis.foto : null

  return (
    <div className="space-y-6">
      <header className="flex items-center gap-4">
        {foto ? (
          <Image src={foto.url!} alt={foto.alt} width={80} height={80} className="size-20 rounded-full object-cover" />
        ) : null}
        <div className="space-y-2">
          <h1 className="text-3xl font-bold">{penulis.nama}</h1>
          {penulis.bio ? <p className="text-slate-600">{penulis.bio}</p> : null}
        </div>
      </header>
      <section className="space-y-4">
        <h2 className="text-xl font-bold">Artikel</h2>
        {artikel.length === 0 ? (
          <p className="text-slate-600">Belum ada artikel.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
            {artikel.map((a) => (
              <KartuSampul key={a.id} href={`/berita/${a.slug}`} judul={a.judul} sampul={a.sampul} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
