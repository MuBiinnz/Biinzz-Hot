import type { Payload } from 'payload'

import { FIELD_HONEYPOT, type GalatLead, type SumberLead, validasiLead } from '@/domain/lead/skema'
import { logger } from '@/lib/logger'

import { hashIp, verifikasiTurnstile } from './keamanan'

/** Maks. lead per IP per jam (backlog PUB-06). */
export const BATAS_PER_JAM = 5

export type HasilForm =
  | { status: 'awal' }
  | { status: 'berhasil' }
  | {
      status: 'galat'
      pesan: string
      galat?: GalatLead
      /** Isian sebelumnya agar user tidak mengetik ulang (tanpa field persetujuan). */
      nilai?: Record<string, string>
    }

const FIELD_FORM = ['nama', 'email', 'telepon', 'perusahaan', 'layanan', 'anggaran', 'pesan']

interface Opsi {
  payload: Payload
  sumber: SumberLead
  input: Record<string, string | undefined>
  ip: string
  garam: string
  turnstileSecret?: string
  verifikasi?: typeof verifikasiTurnstile
  sekarang?: Date
}

/**
 * Memproses kiriman form lead: honeypot → validasi → Turnstile → rate limit → simpan → notifikasi.
 * Tidak pernah melempar ke UI; semua kegagalan menjadi pesan yang bisa dibaca user.
 */
export async function prosesLead({
  payload,
  sumber,
  input,
  ip,
  garam,
  turnstileSecret,
  verifikasi = verifikasiTurnstile,
  sekarang = new Date(),
}: Opsi): Promise<HasilForm> {
  // Bot mengisi honeypot: pura-pura berhasil agar tidak belajar dari penolakan.
  if (input[FIELD_HONEYPOT]) {
    logger.info('lead ditolak: honeypot terisi', { sumber })
    return { status: 'berhasil' }
  }

  const nilai = Object.fromEntries(
    FIELD_FORM.filter((k) => input[k]).map((k) => [k, String(input[k])]),
  )
  const valid = validasiLead(input)
  if (!valid.ok) {
    return {
      status: 'galat',
      pesan: 'Periksa lagi isian yang ditandai.',
      galat: valid.galat,
      nilai,
    }
  }

  const lolos = await verifikasi(input['cf-turnstile-response'], ip, { secret: turnstileSecret })
  if (!lolos) {
    return {
      status: 'galat',
      pesan: 'Verifikasi anti-spam gagal. Muat ulang halaman, lalu kirim lagi.',
      nilai,
    }
  }

  const ipHash = hashIp(ip, garam)
  const sejamLalu = new Date(sekarang.getTime() - 60 * 60 * 1000).toISOString()
  const { totalDocs } = await payload.count({
    collection: 'contact-leads',
    overrideAccess: true,
    where: { and: [{ ipHash: { equals: ipHash } }, { createdAt: { greater_than: sejamLalu } }] },
  })
  if (totalDocs >= BATAS_PER_JAM) {
    logger.warn('lead ditolak: rate limit', { sumber })
    return {
      status: 'galat',
      pesan: 'Terlalu banyak kiriman dari jaringanmu. Coba lagi dalam satu jam.',
      nilai,
    }
  }

  const { data } = valid
  try {
    const lead = await payload.create({
      collection: 'contact-leads',
      overrideAccess: true,
      data: {
        name: data.nama,
        email: data.email,
        phone: data.telepon,
        company: data.perusahaan,
        serviceInterest: await layananValid(payload, data.layanan),
        budgetRange: data.anggaran,
        message: data.pesan,
        source: sumber,
        status: 'baru',
        consentAt: sekarang.toISOString(),
        ipHash,
      },
    })
    // Notifikasi admin: email menyusul saat adapter email dipasang (W5); sementara lewat log,
    // tanpa data pribadi. Admin melihat isi lead di panel.
    logger.info('lead baru diterima', { leadId: lead.id, sumber })
    return { status: 'berhasil' }
  } catch (err) {
    logger.error('lead gagal disimpan', { err, sumber })
    return {
      status: 'galat',
      pesan: 'Kiriman gagal disimpan karena gangguan di server. Coba lagi sebentar lagi.',
      nilai,
    }
  }
}

/** Hanya ID layanan yang benar-benar ada dan terbit yang disimpan. */
async function layananValid(payload: Payload, id?: number): Promise<number | undefined> {
  if (!id) return undefined
  const { totalDocs } = await payload.count({
    collection: 'services',
    overrideAccess: false,
    where: { id: { equals: id } },
  })
  return totalDocs > 0 ? id : undefined
}
