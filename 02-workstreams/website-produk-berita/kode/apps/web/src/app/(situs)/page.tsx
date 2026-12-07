import Link from 'next/link'
import { KartuSampul } from '@/components/KartuSampul'
import { ambilArtikelTerbaru, ambilProdukUnggulan } from '@/lib/data'

// Konten berubah dari admin; jangan diprerender saat build.
export const dynamic = 'force-dynamic'

export default async function Beranda() {
  const [game, berita] = await Promise.all([ambilProdukUnggulan(6), ambilArtikelTerbaru(3)])
  return (
    <div className="space-y-16">
      <div
        aria-hidden="true"
        className="flex h-56 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-sky-400 text-white"
      >
        <span className="text-3xl font-bold">Biinzz</span>
      </div>

      <section className="space-y-4">
        <h2 className="text-2xl font-bold">Untuk Gamer</h2>
        {game.length === 0 ? (
          <p className="text-slate-600">Belum ada game unggulan.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
            {game.map((p) => (
              <KartuSampul key={p.id} href={`/produk/${p.slug}`} judul={p.nama} sampul={p.sampul} />
            ))}
          </div>
        )}
        <Link href="/produk" className="inline-block text-sm underline">
          Lihat semua produk
        </Link>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-bold">Untuk Bisnis</h2>
        <p className="text-slate-600">Website untuk usahamu, mulai dari landing page sampai toko online.</p>
        <Link href="/jasa-web" className="inline-block rounded bg-slate-900 px-4 py-2 font-medium text-white">
          Lihat paket
        </Link>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-bold">Berita terbaru</h2>
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
          {berita.map((a) => (
            <KartuSampul key={a.id} href={`/berita/${a.slug}`} judul={a.judul} sampul={a.sampul} label="Berita" />
          ))}
        </div>
      </section>
    </div>
  )
}
