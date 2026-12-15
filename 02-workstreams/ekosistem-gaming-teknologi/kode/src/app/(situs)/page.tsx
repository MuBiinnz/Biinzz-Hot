import Link from 'next/link'

import { KartuArtikel } from '@/components/berita/KartuArtikel'
import { KartuLayanan } from '@/components/perusahaan/KartuLayanan'
import { Tombol } from '@/components/ui/Tombol'
import { ambilDaftarArtikel } from '@/lib/berita/query'
import { ambilPengaturanSitus } from '@/lib/pengaturan-situs'
import { daftarLayanan } from '@/lib/perusahaan/query'

const JUMLAH_BERITA = 6
const JUMLAH_LAYANAN = 4

function TautanSemua({ href, children }: { href: string; children: string }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-11 items-center font-semibold text-aksen-teks underline underline-offset-4"
    >
      {children}
    </Link>
  )
}

export default async function BerandaPage() {
  const [{ hero, kontak }, berita, layanan] = await Promise.all([
    ambilPengaturanSitus(),
    ambilDaftarArtikel({ halaman: 1, limit: JUMLAH_BERITA }),
    daftarLayanan(),
  ])
  const [utama, ...lainnya] = berita.artikel

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <section className="py-14 sm:py-20">
        <h1 className="max-w-3xl text-4xl font-bold sm:text-5xl lg:text-6xl">
          {hero?.judul || (
            <>
              Berita <span className="text-aksen-teks">gaming</span> &amp; teknologi, plus jasa
              bikin website dan aplikasi.
            </>
          )}
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-teks-redup">
          {hero?.subjudul ||
            'Baca kabar terbaru dunia game dan teknologi, atau ceritakan proyek digital yang ingin kamu bangun.'}
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Tombol href="/berita">Baca berita</Tombol>
          <Tombol href="/layanan" varian="sekunder">
            Lihat layanan
          </Tombol>
        </div>
      </section>

      <section aria-labelledby="judul-berita" className="border-t border-garis py-12">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="judul-berita" className="text-2xl font-bold sm:text-3xl">
            Berita terbaru
          </h2>
          {utama && <TautanSemua href="/berita">Semua berita</TautanSemua>}
        </div>
        {utama ? (
          <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <li className="flex sm:col-span-2 lg:row-span-2">
              <KartuArtikel artikel={utama} tingkatJudul="h3" besar />
            </li>
            {lainnya.map((a) => (
              <li key={a.id} className="flex">
                <KartuArtikel artikel={a} tingkatJudul="h3" />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-6 rounded-sm border border-dashed border-garis-kontrol p-8 text-lg font-semibold">
            Belum ada berita yang terbit.
          </p>
        )}
      </section>

      <section aria-labelledby="judul-layanan" className="border-t border-garis py-12">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="judul-layanan" className="text-2xl font-bold sm:text-3xl">
            Layanan kami
          </h2>
          {layanan.length > JUMLAH_LAYANAN && (
            <TautanSemua href="/layanan">Semua layanan</TautanSemua>
          )}
        </div>
        {layanan.length > 0 ? (
          <ol className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {layanan.slice(0, JUMLAH_LAYANAN).map((l, i) => (
              <li key={l.id}>
                <KartuLayanan layanan={l} nomor={i + 1} tingkatJudul="h3" />
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-6 rounded-sm border border-dashed border-garis-kontrol p-8 text-lg font-semibold">
            Daftar layanan sedang disiapkan.
          </p>
        )}
      </section>

      <section
        aria-labelledby="judul-cta"
        className="sudut-hud relative mb-4 rounded-sm border border-garis bg-permukaan p-8 sm:p-10"
      >
        <h2 id="judul-cta" className="max-w-2xl text-2xl font-bold sm:text-3xl">
          Punya rencana website atau aplikasi?
        </h2>
        <p className="mt-3 max-w-2xl text-teks-redup">
          Ceritakan kebutuhanmu. Kami bantu dari profil perusahaan sampai aplikasi mobile.
        </p>
        <div className="mt-6">
          {kontak?.email ? (
            <Tombol href={`mailto:${kontak.email}`}>Kirim email ke tim kami</Tombol>
          ) : (
            <Tombol href="/layanan">Lihat layanan</Tombol>
          )}
        </div>
      </section>
    </div>
  )
}
