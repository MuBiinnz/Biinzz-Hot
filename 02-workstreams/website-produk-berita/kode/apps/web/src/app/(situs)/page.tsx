import Link from 'next/link'
import { PosterHero } from '@/components/situs/PosterHero'
import { GerakBeranda } from '@/components/showcase/GerakBeranda'
import { Showcase } from '@/components/showcase/Showcase'
import { Tombol } from '@/components/situs/Tombol'
import { KartuSampul } from '@/components/KartuSampul'
import { ambilArtikelTerbaru, ambilBeranda, ambilProdukUnggulan } from '@/lib/data'

// Konten berubah dari admin; jangan diprerender saat build.
export const dynamic = 'force-dynamic'

export default async function Beranda() {
  const [game, berita, beranda] = await Promise.all([ambilProdukUnggulan(6), ambilArtikelTerbaru(3), ambilBeranda()])
  return (
    <div className="space-y-16">
      <GerakBeranda />
      <div id="hero" className="relative isolate overflow-hidden rounded-xl border border-garis bg-permukaan shadow-kartu">
        <Showcase
          modelUrl={beranda.modelShowcase?.url ?? null}
          poster={<PosterHero />}
          label={beranda.modelShowcase?.alt || 'Ilustrasi 3D Biinzz'}
        />
        <div className="relative z-10 space-y-6 px-6 py-16 md:px-12 md:py-24">
          <h1 className="font-judul text-5xl font-bold tracking-tight md:text-7xl">{beranda.judulHero}</h1>
          <p className="max-w-xl text-lg text-teks-2">
            Game seru untuk dimainkan, dan website untuk usahamu, semua dari satu tempat.
          </p>
          <div className="flex flex-wrap gap-3">
            <Tombol varian="gamer" href="/produk?jenis=game">
              Untuk Gamer
            </Tombol>
            <Tombol varian="bisnis" href="/jasa-web">
              Untuk Bisnis
            </Tombol>
          </div>
        </div>
      </div>

      <section data-gerak className="space-y-4">
        <h2 className="text-2xl font-bold">Untuk Gamer</h2>
        {game.length === 0 ? (
          <p className="text-teks-2">Belum ada game unggulan.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
            {game.map((p) => (
              <KartuSampul key={p.id} href={`/produk/${p.slug}`} judul={p.nama} sampul={p.sampul} />
            ))}
          </div>
        )}
        <Link href="/produk" className="inline-flex min-h-11 items-center text-sm text-gamer underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teks">
          Lihat semua produk
        </Link>
      </section>

      <section data-gerak className="space-y-4">
        <h2 className="text-2xl font-bold">Untuk Bisnis</h2>
        <p className="text-teks-2">Website untuk usahamu, mulai dari landing page sampai toko online.</p>
        <Tombol varian="bisnis" href="/jasa-web">
          Lihat paket
        </Tombol>
      </section>

      <section data-gerak className="space-y-4">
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
