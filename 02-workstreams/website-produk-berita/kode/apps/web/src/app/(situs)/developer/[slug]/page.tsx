import { notFound } from 'next/navigation'
import { KartuSampul } from '@/components/KartuSampul'
import type { Metadata } from 'next'
import { ambilDeveloperBySlug } from '@/lib/data'
import { metaDetail, urlSampul } from '@/lib/seo'

// Konten bisa diturunkan kapan saja; jangan di-cache.
export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const hasil = await ambilDeveloperBySlug(slug)
  if (!hasil) return { title: 'Developer tidak ditemukan | Biinzz' }
  const { developer, produk } = hasil
  return metaDetail({
    judul: developer.namaStudio || developer.nama,
    deskripsi: developer.bio,
    path: `/developer/${developer.slug}`,
    gambar: urlSampul(typeof developer.foto === 'object' ? developer.foto : null) ?? urlSampul(produk[0]?.sampul),
  })
}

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
