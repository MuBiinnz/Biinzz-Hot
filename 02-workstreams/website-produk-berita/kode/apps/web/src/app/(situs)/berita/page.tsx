import Link from 'next/link'
import { KartuSampul } from '@/components/KartuSampul'
import { ambilArtikel, ambilKategori, batasiHalaman } from '@/lib/data'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Berita | Biinzz' }

type Params = { kategori?: string; q?: string; halaman?: string }

const satu = (v: string | string[] | undefined) => (typeof v === 'string' && v ? v : undefined)

export default async function Berita({ searchParams }: { searchParams: Promise<Params> }) {
  const sp = await searchParams
  const kategori = satu(sp.kategori)
  const q = satu(sp.q)?.slice(0, 100)
  const halamanMinta = batasiHalaman(Number.parseInt(satu(sp.halaman) ?? '1', 10))
  const [daftarKategori, hasil] = await Promise.all([
    ambilKategori(),
    ambilArtikel({ kategori, q, halaman: halamanMinta }),
  ])

  const href = (ubah: { kategori?: string; halaman?: number }) => {
    const p = new URLSearchParams()
    const k = 'kategori' in ubah ? ubah.kategori : kategori
    if (k) p.set('kategori', k)
    if (q) p.set('q', q)
    if (ubah.halaman && ubah.halaman > 1) p.set('halaman', String(ubah.halaman))
    const s = p.toString()
    return s ? `/berita?${s}` : '/berita'
  }
  const kelas = (aktif: boolean) =>
    `inline-flex min-h-11 items-center rounded-full border px-4 text-sm ${aktif ? 'border-teks bg-teks text-latar' : 'border-kontrol'}`

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Berita</h1>
      <form action="/berita" role="search" className="flex gap-2">
        {kategori ? <input type="hidden" name="kategori" value={kategori} /> : null}
        <input
          type="search"
          name="q"
          defaultValue={q ?? ''}
          aria-label="Cari berita"
          placeholder="Cari berita"
          className="w-full max-w-sm rounded border border-kontrol bg-permukaan px-3 py-2"
        />
        <button type="submit" className="min-h-11 rounded bg-teks px-4 py-2 text-latar hover:bg-teks-2">
          Cari
        </button>
      </form>
      <nav aria-label="Filter kategori" className="flex flex-wrap gap-2">
        <Link href={href({ kategori: undefined })} className={kelas(!kategori)}>
          Semua
        </Link>
        {daftarKategori.map((k) => (
          <Link key={k.id} href={href({ kategori: k.slug ?? undefined })} className={kelas(kategori === k.slug)}>
            {k.nama}
          </Link>
        ))}
      </nav>
      {hasil.docs.length === 0 ? (
        <p className="text-teks-2">
          {halamanMinta > 1 ? (
            <>
              Tidak ada berita di halaman ini.{' '}
              <Link href={href({ halaman: 1 })} className="inline-flex min-h-11 items-center underline">
                Kembali ke halaman 1
              </Link>
            </>
          ) : (
            'Belum ada berita.'
          )}
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
          {hasil.docs.map((a) => (
            <KartuSampul
              key={a.id}
              href={`/berita/${a.slug}`}
              judul={a.judul}
              sampul={a.sampul}
              label={typeof a.kategori === 'object' && a.kategori ? a.kategori.nama : undefined}
            />
          ))}
        </div>
      )}
      {hasil.totalHalaman > 1 ? (
        <nav aria-label="Halaman" className="flex items-center gap-4">
          {hasil.halaman > 1 ? <Link href={href({ halaman: hasil.halaman - 1 })} className="inline-flex min-h-11 items-center underline">Sebelumnya</Link> : null}
          <span className="text-sm text-teks-2">
            Halaman {hasil.halaman} dari {hasil.totalHalaman}
          </span>
          {hasil.halaman < hasil.totalHalaman ? (
            <Link href={href({ halaman: hasil.halaman + 1 })} className="inline-flex min-h-11 items-center underline">Berikutnya</Link>
          ) : null}
        </nav>
      ) : null}
    </div>
  )
}
