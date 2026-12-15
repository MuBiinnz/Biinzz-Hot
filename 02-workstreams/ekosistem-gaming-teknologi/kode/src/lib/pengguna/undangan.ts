import type { Payload, PayloadRequest } from 'payload'

// Sengaja tidak memakai `urlSitus` (seo-situs): modul itu meng-import config Payload, dan
// berkas ini dipakai hook koleksi Users, sehingga import-nya akan melingkar.
import { getEnv } from '@/lib/env'

/** Tautan undangan berlaku 72 jam; membuat tautan baru membatalkan tautan lama. */
export const MASA_BERLAKU_UNDANGAN_MS = 72 * 60 * 60 * 1000

/** Adapter email bawaan Payload ('console') hanya mencatat ke log: anggap email belum terpasang. */
export const emailTerpasang = (payload: Payload): boolean =>
  !!payload.email && payload.email.name !== 'console'

export interface HasilUndangan {
  tautan: string
  berlakuSampai: string
  terkirim: boolean
}

/**
 * Undangan = token set-password (mekanisme reset password Payload) dengan masa berlaku 72 jam.
 * Bila adapter email terpasang, tautan dikirim ke pengguna; bila belum, admin menyalinnya
 * dan mengirim lewat kanal lain. Token tidak pernah ditulis ke log atau audit.
 */
export async function buatUndangan(
  payload: Payload,
  pengguna: { email: string; name?: string | null },
  req?: Partial<PayloadRequest>,
): Promise<HasilUndangan> {
  const token = await payload.forgotPassword({
    collection: 'users',
    data: { email: pengguna.email },
    disableEmail: true,
    expiration: MASA_BERLAKU_UNDANGAN_MS,
    req,
  })
  const berlakuSampai = new Date(Date.now() + MASA_BERLAKU_UNDANGAN_MS).toISOString()
  const tautan = new URL(`/admin/reset/${token}`, getEnv().NEXT_PUBLIC_SITE_URL).toString()

  let terkirim = false
  if (emailTerpasang(payload)) {
    await payload.sendEmail({
      to: pengguna.email,
      subject: 'Undangan menulis di BiinzzHot',
      text: [
        `Halo${pengguna.name ? ` ${pengguna.name}` : ''},`,
        '',
        'Anda diundang untuk menulis di BiinzzHot. Buat kata sandi Anda lewat tautan berikut:',
        tautan,
        '',
        'Tautan berlaku 72 jam. Bila sudah kedaluwarsa, minta tautan baru ke admin.',
      ].join('\n'),
    })
    terkirim = true
  }
  return { tautan, berlakuSampai, terkirim }
}
