import { notFound } from 'next/navigation'
import { KartuSampul } from '@/components/KartuSampul'
import { ambilDeveloperBySlug } from '@/lib/data'

// Konten bisa diturunkan kapan saja; jangan di-cache.
export const dynamic = 'force-dynamic'

export default async function HalamanDeveloper({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const hasil = await ambilDeveloperBySlug(slug)
  if (!hasil) notFound()
  const { developer, produk } = hasil

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold">{developer.namaStudio || developer.nama}</h1>
        {developer.bio ? <p className="text-slate-600">{developer.bio}</p> : null}
      </header>
      <section className="space-y-4">
        <h2 className="text-xl font-bold">Produk</h2>
        {produk.length === 0 ? (
          <p className="text-slate-600">Belum ada produk.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
            {produk.map((p) => (
              <KartuSampul key={p.id} href={`/produk/${p.slug}`} judul={p.nama} sampul={p.sampul} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
