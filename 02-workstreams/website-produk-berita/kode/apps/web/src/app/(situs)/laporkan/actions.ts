'use server'

import { headers } from 'next/headers'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { verifikasiTurnstile } from '@/lib/turnstile'

type Hasil = { ok: boolean; pesan: string }

const teks = (f: FormData, k: string) => (typeof f.get(k) === 'string' ? (f.get(k) as string).trim() : '')

export async function kirimLaporan(formData: FormData): Promise<Hasil> {
  try {
    const ip = (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim()
    if (!(await verifikasiTurnstile(teks(formData, 'cf-turnstile-response'), ip))) {
      return { ok: false, pesan: 'Verifikasi gagal, silakan coba lagi.' }
    }

    const jenisTarget = teks(formData, 'jenisTarget')
    const idTarget = teks(formData, 'idTarget')
    const alasan = teks(formData, 'alasan')
    if (jenisTarget !== 'artikel' && jenisTarget !== 'produk') return { ok: false, pesan: 'Jenis konten tidak valid.' }
    if (!alasan) return { ok: false, pesan: 'Alasan wajib diisi.' }
    if (alasan.length > 1000) return { ok: false, pesan: 'Alasan maksimal 1000 karakter.' }

    const payload = await getPayload({ config })
    // Hanya konten terbit yang bisa dilaporkan; id non-numerik tidak pernah sampai ke database.
    const ada = /^\d{1,15}$/.test(idTarget)
      ? (
          await payload.find({
            collection: jenisTarget,
            where: { and: [{ id: { equals: idTarget } }, { status: { equals: 'terbit' } }] },
            limit: 1,
            depth: 0,
            pagination: false,
            overrideAccess: true,
          })
        ).docs.length > 0
      : false
    if (!ada) return { ok: false, pesan: 'Konten yang dilaporkan tidak ditemukan.' }

    await payload.create({
      collection: 'laporan',
      data: { jenisTarget, idTarget, alasan, status: 'baru' },
      overrideAccess: false,
    })
    return { ok: true, pesan: 'Terima kasih, laporan Anda kami terima' }
  } catch {
    return { ok: false, pesan: 'Laporan gagal dikirim, silakan coba lagi.' }
  }
}
