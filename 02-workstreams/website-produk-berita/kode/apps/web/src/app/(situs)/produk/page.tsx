import Link from 'next/link'
import { KartuSampul } from '@/components/KartuSampul'
import { ambilJenisProduk, ambilProduk } from '@/lib/data'

export const metadata = { title: 'Produk | Biinzz' }

export default async function Katalog({ searchParams }: { searchParams: Promise<{ jenis?: string }> }) {
  const { jenis } = await searchParams
  const jenisAktif = typeof jenis === 'string' && jenis ? jenis : undefined
  const [daftarJenis, produk] = await Promise.all([ambilJenisProduk(), ambilProduk({ jenis: jenisAktif })])
  const kelas = (aktif: boolean) =>
    `inline-flex min-h-11 items-center rounded-full border px-4 text-sm ${aktif ? 'border-teks bg-teks text-latar' : 'border-kontrol'}`

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Produk</h1>
      <nav aria-label="Filter jenis" className="flex flex-wrap gap-2">
        <Link href="/produk" className={kelas(!jenisAktif)}>
          Semua
        </Link>
        {daftarJenis.map((j) => (
          <Link key={j.id} href={`/produk?jenis=${j.slug}`} className={kelas(jenisAktif === j.slug)}>
            {j.nama}
          </Link>
        ))}
      </nav>
      {produk.length === 0 ? (
        <p className="text-teks-2">Belum ada produk.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
          {produk.map((p) => (
            <KartuSampul
              key={p.id}
              href={`/produk/${p.slug}`}
              judul={p.nama}
              sampul={p.sampul}
              label={typeof p.jenis === 'object' ? p.jenis.nama : undefined}
            />
          ))}
        </div>
      )}
    </div>
  )
}
