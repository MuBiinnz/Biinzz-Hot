import Link from 'next/link'

export default function TidakDitemukan() {
  return (
    <main className="mx-auto max-w-xl px-4 py-16 text-center">
      <h1 className="text-2xl font-bold">Halaman tidak ditemukan</h1>
      <p className="mt-3">Halaman yang Anda cari tidak ada atau sudah dipindahkan.</p>
      <Link href="/" className="mt-6 inline-block underline underline-offset-4">
        Kembali ke beranda
      </Link>
    </main>
  )
}
