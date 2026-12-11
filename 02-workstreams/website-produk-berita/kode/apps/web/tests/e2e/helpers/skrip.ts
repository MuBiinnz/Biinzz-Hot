import type { Page } from '@playwright/test'

// Kumpulkan isi semua respons skrip, lalu hitung berapa yang memuat `penanda`.
// Panggil fungsi yang dikembalikan setelah halaman selesai memuat.
export function pantauSkrip(page: Page, penanda: string) {
  const isi: Promise<string>[] = []
  page.on('response', (r) => {
    if (r.request().resourceType() !== 'script') return
    isi.push(r.text().catch(() => ''))
  })
  return async () => (await Promise.all(isi)).filter((t) => t.includes(penanda)).length
}
