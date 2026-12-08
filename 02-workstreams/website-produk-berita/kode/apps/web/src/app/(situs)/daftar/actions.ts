'use server'

import { headers } from 'next/headers'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { verifikasiTurnstile } from '@/lib/turnstile'

type Hasil = { ok: true } | { ok: false; pesan: string }

const teks = (f: FormData, k: string) => (typeof f.get(k) === 'string' ? (f.get(k) as string).trim() : '')

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const EMAIL_SUDAH_ADA = 'Email sudah terdaftar'

const adalahPelanggaranUnik = (err: unknown): boolean => {
  const e = err as { code?: string; cause?: { code?: string }; message?: string; data?: { errors?: { path?: string }[] } }
  return (
    e?.code === '23505' ||
    e?.cause?.code === '23505' ||
    !!e?.data?.errors?.some((x) => x.path === 'email') ||
    /unique|already|duplicate/i.test(e?.message ?? '')
  )
}

export async function daftarKontributor(formData: FormData): Promise<Hasil> {
  try {
    const ip = (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim()
    if (!(await verifikasiTurnstile(teks(formData, 'cf-turnstile-response'), ip))) {
      return { ok: false, pesan: 'Verifikasi gagal, silakan coba lagi.' }
    }

    const nama = teks(formData, 'nama')
    const email = teks(formData, 'email').toLowerCase()
    // Sandi tidak di-trim: login Payload memakai nilai mentah.
    const password = typeof formData.get('password') === 'string' ? (formData.get('password') as string) : ''
    const peran = teks(formData, 'peran')
    const alasanDaftar = teks(formData, 'alasanDaftar')

    if (!nama) return { ok: false, pesan: 'Nama wajib diisi.' }
    if (nama.length > 100) return { ok: false, pesan: 'Nama maksimal 100 karakter.' }
    if (!EMAIL.test(email) || email.length > 200) return { ok: false, pesan: 'Email tidak valid.' }
    if (password.length < 8) return { ok: false, pesan: 'Kata sandi minimal 8 karakter.' }
    if (password.length > 128) return { ok: false, pesan: 'Kata sandi maksimal 128 karakter.' }
    if (peran !== 'penulis' && peran !== 'developer') return { ok: false, pesan: 'Pilih peran penulis atau developer.' }
    if (!alasanDaftar) return { ok: false, pesan: 'Alasan mendaftar wajib diisi.' }
    if (alasanDaftar.length > 1000) return { ok: false, pesan: 'Alasan mendaftar maksimal 1000 karakter.' }

    const payload = await getPayload({ config })
    // Hook Users menjadikan pengguna pertama admin; pendaftaran publik tidak boleh memicunya.
    const { totalDocs: jumlahUser } = await payload.count({ collection: 'users', overrideAccess: true })
    if (jumlahUser === 0) return { ok: false, pesan: 'Pendaftaran belum dibuka.' }
    const ada = await payload.count({ collection: 'users', where: { email: { equals: email } }, overrideAccess: true })
    if (ada.totalDocs > 0) return { ok: false, pesan: EMAIL_SUDAH_ADA }

    try {
      // overrideAccess:true karena create publik ditutup; whitelist field + hook pendaftaran aman (tanpa user) memaksa peran/status.
      await payload.create({
        collection: 'users',
        data: { nama, email, password, role: peran, alasanDaftar, status: 'menunggu' },
        overrideAccess: true,
      })
    } catch (err) {
      if (adalahPelanggaranUnik(err)) return { ok: false, pesan: EMAIL_SUDAH_ADA }
      throw err
    }
    return { ok: true }
  } catch {
    return { ok: false, pesan: 'Pendaftaran gagal, silakan coba lagi.' }
  }
}
