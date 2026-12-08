// Dijalankan Next saat server boot. Di produksi, migrasi Payload dijalankan di sini
// (bukan lazy saat request pertama) supaya kegagalan menghentikan proses dan
// `restart: unless-stopped` bekerja. Validasi env dijalankan lebih dulu (tidak pernah saat `next build`).
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return
  if (process.env.NEXT_PHASE === 'phase-production-build') return
  if (process.env.NODE_ENV !== 'production') return

  try {
    const { validasiEnv } = await import('./lib/env')
    for (const p of validasiEnv(process.env, 'production')) console.warn(`[boot] Peringatan: ${p}`)
  } catch (galat) {
    const pesan = galat instanceof Error ? galat.message : 'tidak diketahui'
    console.error(`[boot] ${pesan}`)
    process.exit(1)
    return
  }

  try {
    const { getPayload } = await import('payload')
    const { default: config } = await import('@payload-config')
    await getPayload({ config })
  } catch (galat) {
    const pesan = galat instanceof Error ? galat.message : 'tidak diketahui'
    console.error(`[boot] Gagal menjalankan migrasi/inisialisasi database: ${pesan}`)
    process.exit(1)
  }
}
