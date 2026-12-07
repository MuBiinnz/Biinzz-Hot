import Link from 'next/link'
import { KartuSampul } from '@/components/KartuSampul'
import { ambilJenisProduk, ambilProduk } from '@/lib/data'

export const metadata = { title: 'Produk | Biinzz' }

export default async function Katalog({ searchParams }: { searchParams: Promise<{ jenis?: string }> }) {
  const { jenis } = await searchParams
  const jenisAktif = typeof jenis === 'string' && jenis ? jenis : undefined
  const [daftarJenis, produk] = await Promise.all([ambilJenisProduk(), ambilProduk({ jenis: jenisAktif })])
  const kelas = (aktif: boolean) =>
    `rounded-full border px-3 py-1 text-sm ${aktif ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300'}`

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
        <p className="text-slate-600">Belum ada produk.</p>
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
