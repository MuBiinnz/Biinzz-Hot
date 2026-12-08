'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { LABEL_ANGGARAN, LABEL_JENIS_WEBSITE } from '@/lib/labelBrief'
import { verifikasiTurnstile } from '@/lib/turnstile'
import { buatTautanWhatsApp } from '@/lib/whatsapp'

type Gagal = { ok: false; pesan: string }

const teks = (f: FormData, k: string) => (typeof f.get(k) === 'string' ? (f.get(k) as string).trim() : '')

export async function kirimBrief(formData: FormData): Promise<Gagal> {
  const ip = (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim()
  if (!(await verifikasiTurnstile(teks(formData, 'cf-turnstile-response'), ip))) {
    return { ok: false, pesan: 'Verifikasi gagal, silakan coba lagi.' }
  }

  const nama = teks(formData, 'nama')
  const kontakWa = teks(formData, 'kontakWa')
  const namaUsaha = teks(formData, 'namaUsaha')
  const jenisWebsite = teks(formData, 'jenisWebsite')
  const anggaranKisaran = teks(formData, 'anggaranKisaran') || 'belum-tahu'
  const keinginanDesain = teks(formData, 'keinginanDesain')
  const paketId = teks(formData, 'paket')

  if (!nama) return { ok: false, pesan: 'Nama wajib diisi.' }
  if (!/^\+?[\d\s-]{8,20}$/.test(kontakWa)) return { ok: false, pesan: 'Nomor WhatsApp tidak valid.' }
  if (!Object.hasOwn(LABEL_JENIS_WEBSITE, jenisWebsite)) return { ok: false, pesan: 'Pilih jenis website.' }
  if (!Object.hasOwn(LABEL_ANGGARAN, anggaranKisaran)) return { ok: false, pesan: 'Pilih kisaran anggaran.' }
  if (keinginanDesain.length > 2000) return { ok: false, pesan: 'Keinginan desain maksimal 2000 karakter.' }

  let paketNama: string | undefined
  let paket: number | undefined
  let id: number | string
  try {
    const payload = await getPayload({ config })
    if (paketId) {
      const doc = await payload.findByID({ collection: 'paket', id: paketId, depth: 0, overrideAccess: false }).catch(() => null)
      if (doc) {
        paket = doc.id
        paketNama = doc.nama
      }
    }
    const brief = await payload.create({
      collection: 'brief',
      data: {
        nama,
        kontakWa,
        namaUsaha,
        paket,
        jenisWebsite: jenisWebsite as keyof typeof LABEL_JENIS_WEBSITE,
        anggaranKisaran: anggaranKisaran as keyof typeof LABEL_ANGGARAN,
        keinginanDesain,
        status: 'baru',
      },
      overrideAccess: true,
    })
    id = brief.id
  } catch {
    return { ok: false, pesan: 'Brief gagal disimpan, silakan coba lagi.' }
  }

  redirect(
    buatTautanWhatsApp(process.env.WA_ADMIN!, {
      id,
      nama,
      namaUsaha: namaUsaha || '-',
      paketNama,
      jenisWebsite,
      anggaranKisaran,
      keinginanDesain,
    }),
  )
}
