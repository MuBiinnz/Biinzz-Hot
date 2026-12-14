'use client'

/** Cadangan terakhir bila layout root sendiri gagal dirender. */
export default function GalatGlobal({ error }: { error: Error & { digest?: string } }) {
  return (
    <html lang="id">
      <body
        style={{ fontFamily: 'system-ui, sans-serif', textAlign: 'center', padding: '4rem 1rem' }}
      >
        <h1>Terjadi kesalahan</h1>
        <p>Maaf, situs sedang bermasalah. Silakan muat ulang beberapa saat lagi.</p>
        {error.digest && <p style={{ opacity: 0.7 }}>Kode: {error.digest}</p>}
      </body>
    </html>
  )
}
