'use client'

export default function GalatHalaman({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <main className="mx-auto max-w-xl px-4 py-16 text-center">
      <h1 className="text-2xl font-bold">Terjadi kesalahan</h1>
      <p className="mt-3">Maaf, halaman ini gagal dimuat. Silakan coba lagi.</p>
      {error.digest && <p className="mt-2 text-sm opacity-70">Kode: {error.digest}</p>}
      <button
        type="button"
        onClick={reset}
        className="mt-6 rounded-md border px-4 py-2 font-medium focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        Coba lagi
      </button>
    </main>
  )
}
