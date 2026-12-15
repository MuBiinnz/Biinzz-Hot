import type { Payload } from 'payload'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import { BATAS_PER_JAM, prosesLead } from '@/lib/lead/proses'
import type { User } from '@/payload-types'

import { buatPengguna, getTestPayload } from './helpers'

let payload: Payload
let admin: User
let editor: User
let nomorIp = 0

const valid = {
  nama: 'Budi Uji Lead',
  email: 'budi@contoh.id',
  pesan: 'Saya butuh website company profile untuk usaha saya.',
  setuju: 'on',
}
const ipBaru = () => `203.0.113.${++nomorIp}`
const proses = (input: Record<string, string | undefined>, ip = ipBaru(), lain = {}) =>
  prosesLead({ payload, sumber: 'kontak', input, ip, garam: 'garam-uji', ...lain })

const jumlahLead = async (email: string) =>
  (
    await payload.count({
      collection: 'contact-leads',
      overrideAccess: true,
      where: { email: { equals: email } },
    })
  ).totalDocs

beforeAll(async () => {
  payload = await getTestPayload()
  admin = await buatPengguna(payload, 'admin')
  editor = await buatPengguna(payload, 'editor')
})

describe('prosesLead', () => {
  it('isian valid tersimpan dengan status baru, sumber, persetujuan, dan hash IP', async () => {
    const h = await proses({ ...valid, email: 'valid@contoh.id', perusahaan: 'PT Uji' })
    expect(h.status).toBe('berhasil')
    const { docs } = await payload.find({
      collection: 'contact-leads',
      overrideAccess: true,
      where: { email: { equals: 'valid@contoh.id' } },
      showHiddenFields: true,
    })
    expect(docs).toHaveLength(1)
    expect(docs[0]).toMatchObject({ status: 'baru', source: 'kontak', company: 'PT Uji' })
    expect(docs[0].consentAt).toBeTruthy()
    expect(docs[0].ipHash).toMatch(/^[0-9a-f]{64}$/)
  })

  it('isian tidak valid: galat per field, isian dikembalikan, tidak tersimpan', async () => {
    const h = await proses({ nama: 'B', email: 'salah', pesan: 'pendek' })
    expect(h.status).toBe('galat')
    if (h.status !== 'galat') return
    expect(h.galat?.nama).toBeTruthy()
    expect(h.galat?.email).toBeTruthy()
    expect(h.galat?.setuju).toBeTruthy()
    expect(h.nilai?.email).toBe('salah')
    expect(await jumlahLead('salah')).toBe(0)
  })

  it('honeypot terisi: pura-pura berhasil, tidak tersimpan', async () => {
    const h = await proses({ ...valid, email: 'bot@contoh.id', situs_web: 'http://spam' })
    expect(h.status).toBe('berhasil')
    expect(await jumlahLead('bot@contoh.id')).toBe(0)
  })

  it('Turnstile gagal: ditolak dan tidak tersimpan', async () => {
    const verifikasi = vi.fn(async () => false)
    const h = await proses({ ...valid, email: 'ts@contoh.id' }, ipBaru(), {
      turnstileSecret: 'rahasia',
      verifikasi,
    })
    expect(h.status).toBe('galat')
    expect(verifikasi).toHaveBeenCalled()
    expect(await jumlahLead('ts@contoh.id')).toBe(0)
  })

  it(`rate limit: kiriman ke-${BATAS_PER_JAM + 1} dari IP yang sama dalam sejam ditolak`, async () => {
    const ip = ipBaru()
    for (let i = 0; i < BATAS_PER_JAM; i++) {
      expect((await proses({ ...valid, email: `rl${i}@contoh.id` }, ip)).status).toBe('berhasil')
    }
    const h = await proses({ ...valid, email: 'rl-lebih@contoh.id' }, ip)
    expect(h.status).toBe('galat')
    if (h.status === 'galat') expect(h.pesan).toMatch(/Terlalu banyak/)
    expect(await jumlahLead('rl-lebih@contoh.id')).toBe(0)
    // IP lain tidak terdampak.
    expect((await proses({ ...valid, email: 'ip-lain@contoh.id' })).status).toBe('berhasil')
  })

  it('ID layanan yang tidak ada/terbit tidak disimpan', async () => {
    await proses({ ...valid, email: 'layanan@contoh.id', layanan: '999999' })
    const { docs } = await payload.find({
      collection: 'contact-leads',
      overrideAccess: true,
      where: { email: { equals: 'layanan@contoh.id' } },
      depth: 0,
    })
    expect(docs[0].serviceInterest).toBeFalsy()
  })
})

describe('akses contact-leads', () => {
  it('tidak ada yang bisa membuat lead lewat API (hanya Server Action)', async () => {
    for (const user of [admin, editor, undefined]) {
      await expect(
        payload.create({
          collection: 'contact-leads',
          overrideAccess: false,
          user,
          data: {
            name: 'x',
            email: 'x@contoh.id',
            message: 'x',
            source: 'kontak',
            status: 'baru',
            consentAt: new Date().toISOString(),
          },
        }),
      ).rejects.toThrow()
    }
  })

  it('admin bisa membaca, editor dan visitor tidak; hash IP tidak terbaca', async () => {
    const { docs } = await payload.find({
      collection: 'contact-leads',
      overrideAccess: false,
      user: admin,
      limit: 1,
    })
    expect(docs.length).toBe(1)
    expect(docs[0]).not.toHaveProperty('ipHash')
    await expect(
      payload.find({ collection: 'contact-leads', overrideAccess: false, user: editor }),
    ).rejects.toThrow()
    await expect(
      payload.find({ collection: 'contact-leads', overrideAccess: false }),
    ).rejects.toThrow()
  })
})
