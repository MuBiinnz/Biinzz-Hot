// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Payload } from 'payload'
import { bersihkan, buatUser, getTestPayload } from '../helpers/payload'

vi.mock('next/headers', () => ({ headers: async () => new Headers() }))
vi.mock('@/lib/turnstile', () => ({ verifikasiTurnstile: vi.fn(async (token: string) => token === 'ok') }))

const form = (isi: Record<string, string>) => {
  const fd = new FormData()
  for (const [k, v] of Object.entries(isi)) fd.set(k, v)
  return fd
}

const valid = {
  nama: 'Calon Penulis',
  email: 'calon@contoh.test',
  password: 'sandi-aman-123',
  peran: 'penulis',
  alasanDaftar: 'Ingin menulis soal game.',
  'cf-turnstile-response': 'ok',
}

describe('daftarKontributor', () => {
  let payload: Payload
  let daftarKontributor: (fd: FormData) => Promise<{ ok: true } | { ok: false; pesan: string }>

  beforeEach(async () => {
    payload = await getTestPayload()
    await bersihkan(payload)
    await buatUser(payload, { role: 'admin' })
    ;({ daftarKontributor } = await import('@/app/(situs)/daftar/actions'))
  })

  it('mendaftarkan penulis dengan status menunggu', async () => {
    expect(await daftarKontributor(form(valid))).toEqual({ ok: true })
    const { docs } = await payload.find({ collection: 'users', where: { email: { equals: valid.email } }, overrideAccess: true })
    expect(docs[0]).toMatchObject({ role: 'penulis', status: 'menunggu', nama: 'Calon Penulis' })
  })

  it('menolak pendaftaran saat tabel users kosong (tidak boleh jadi admin)', async () => {
    await bersihkan(payload)
    expect(await daftarKontributor(form(valid))).toEqual({ ok: false, pesan: 'Pendaftaran belum dibuka.' })
    expect((await payload.count({ collection: 'users', overrideAccess: true })).totalDocs).toBe(0)
  })

  it('tidak memangkas spasi pada kata sandi', async () => {
    const password = '  spasi-di-tepi  '
    expect(await daftarKontributor(form({ ...valid, password }))).toEqual({ ok: true })
    await payload.update({ collection: 'users', where: { email: { equals: valid.email } }, data: { status: 'disetujui' }, overrideAccess: true })
    const hasil = await payload.login({ collection: 'users', data: { email: valid.email, password } })
    expect(hasil.token).toBeTruthy()
  })

  it('mendaftarkan developer', async () => {
    expect(await daftarKontributor(form({ ...valid, peran: 'developer' }))).toEqual({ ok: true })
    const { docs } = await payload.find({ collection: 'users', where: { email: { equals: valid.email } }, overrideAccess: true })
    expect(docs[0]).toMatchObject({ role: 'developer', status: 'menunggu' })
  })

  it('menolak peran admin dan tidak membuat akun', async () => {
    const hasil = await daftarKontributor(form({ ...valid, peran: 'admin' }))
    expect(hasil.ok).toBe(false)
    const { totalDocs } = await payload.count({ collection: 'users', where: { email: { equals: valid.email } }, overrideAccess: true })
    expect(totalDocs).toBe(0)
  })

  it('menolak Turnstile tidak valid', async () => {
    const hasil = await daftarKontributor(form({ ...valid, 'cf-turnstile-response': 'salah' }))
    expect(hasil).toEqual({ ok: false, pesan: 'Verifikasi gagal, silakan coba lagi.' })
  })

  it('menolak isian wajib kosong dan sandi pendek', async () => {
    for (const k of ['nama', 'email', 'alasanDaftar']) {
      expect((await daftarKontributor(form({ ...valid, [k]: '   ' }))).ok).toBe(false)
    }
    expect((await daftarKontributor(form({ ...valid, password: '1234567' }))).ok).toBe(false)
  })

  it('email duplikat mengembalikan pesan tepat', async () => {
    await daftarKontributor(form(valid))
    expect(await daftarKontributor(form(valid))).toEqual({ ok: false, pesan: 'Email sudah terdaftar' })
  })
})
