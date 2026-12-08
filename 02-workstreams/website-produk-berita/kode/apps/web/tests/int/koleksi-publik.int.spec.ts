// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Payload } from 'payload'
import { bersihkan, buatUser, getTestPayload } from '../helpers/payload'

describe('brief dan laporan publik', () => {
  let payload: Payload

  beforeEach(async () => {
    payload = await getTestPayload()
    await bersihkan(payload)
  })

  const briefBaru = (data: Record<string, unknown> = {}) => ({
    nama: 'Budi',
    kontakWa: '081234567890',
    jenisWebsite: 'company-profile',
    ...data,
  })

  it('anonim tidak bisa membuat brief lewat Local API (create admin-only)', async () => {
    await expect(
      payload.create({ collection: 'brief', data: briefBaru() as never, overrideAccess: false }),
    ).rejects.toThrow()
  })

  it('anonim tidak bisa find brief', async () => {
    await payload.create({ collection: 'brief', data: briefBaru() as never, overrideAccess: true })
    await expect(payload.find({ collection: 'brief', overrideAccess: false })).rejects.toThrow()
  })

  it('brief menolak keinginanDesain > 2000 dan kontakWa kosong', async () => {
    await expect(
      payload.create({
        collection: 'brief',
        data: briefBaru({ keinginanDesain: 'x'.repeat(2001) }) as never,
        overrideAccess: true,
      }),
    ).rejects.toThrow()
    await expect(
      payload.create({
        collection: 'brief',
        data: briefBaru({ kontakWa: undefined }) as never,
        overrideAccess: true,
      }),
    ).rejects.toThrow()
    for (const data of [
      briefBaru({ nama: 'x'.repeat(101) }),
      briefBaru({ kontakWa: '1'.repeat(21) }),
      briefBaru({ namaUsaha: 'x'.repeat(151) }),
    ]) {
      await expect(payload.create({ collection: 'brief', data: data as never, overrideAccess: true })).rejects.toThrow()
    }
  })

  it('anonim tidak bisa membuat laporan, tidak bisa membaca; idTarget maks 40', async () => {
    await expect(
      payload.create({
        collection: 'laporan',
        data: { jenisTarget: 'artikel', idTarget: '1', alasan: 'spam' } as never,
        overrideAccess: false,
      }),
    ).rejects.toThrow()
    await expect(
      payload.create({
        collection: 'laporan',
        data: { jenisTarget: 'artikel', idTarget: '1'.repeat(41), alasan: 'spam' } as never,
        overrideAccess: true,
      }),
    ).rejects.toThrow()
    await expect(payload.find({ collection: 'laporan', overrideAccess: false })).rejects.toThrow()
  })

  it('admin bisa mengubah status brief', async () => {
    const admin = await buatUser(payload, { role: 'admin' })
    const b = await payload.create({
      collection: 'brief',
      data: briefBaru() as never,
      overrideAccess: true,
    })
    const u = await payload.update({
      collection: 'brief',
      id: b.id,
      data: { status: 'dihubungi' },
      user: admin,
      overrideAccess: false,
    })
    expect(u.status).toBe('dihubungi')
  })
})

describe('paket dan faq', () => {
  let payload: Payload

  beforeEach(async () => {
    payload = await getTestPayload()
    await bersihkan(payload)
  })

  it('publik membaca paket dan faq, tetapi tidak menulis', async () => {
    const admin = await buatUser(payload, { role: 'admin' })
    await payload.create({
      collection: 'paket',
      data: { nama: 'Basic', hargaMulai: 1500000 },
      user: admin,
      overrideAccess: false,
    })
    await payload.create({
      collection: 'faq',
      data: { pertanyaan: 'Berapa lama?', jawaban: '2 minggu' },
      user: admin,
      overrideAccess: false,
    })
    expect((await payload.find({ collection: 'paket', overrideAccess: false })).totalDocs).toBe(1)
    expect((await payload.find({ collection: 'faq', overrideAccess: false })).totalDocs).toBe(1)
    await expect(
      payload.create({
        collection: 'paket',
        data: { nama: 'X', hargaMulai: 1 },
        overrideAccess: false,
      }),
    ).rejects.toThrow()
    await expect(
      payload.create({
        collection: 'faq',
        data: { pertanyaan: 'a', jawaban: 'b' },
        overrideAccess: false,
      }),
    ).rejects.toThrow()
  })

  it('hargaMulai wajib dan tidak negatif; faq wajib pertanyaan dan jawaban', async () => {
    await expect(
      payload.create({
        collection: 'paket',
        data: { nama: 'X', hargaMulai: -1 },
        overrideAccess: true,
      }),
    ).rejects.toThrow()
    await expect(
      payload.create({ collection: 'paket', data: { nama: 'X' } as never, overrideAccess: true }),
    ).rejects.toThrow()
    await expect(
      payload.create({
        collection: 'faq',
        data: { pertanyaan: 'a' } as never,
        overrideAccess: true,
      }),
    ).rejects.toThrow()
  })
})

describe('email pendaftar baru', () => {
  let payload: Payload
  const emailAsal = process.env.ADMIN_EMAIL

  beforeEach(async () => {
    payload = await getTestPayload()
    await bersihkan(payload)
    await buatUser(payload, { role: 'admin' })
  })

  afterEach(() => {
    vi.restoreAllMocks()
    if (emailAsal === undefined) delete process.env.ADMIN_EMAIL
    else process.env.ADMIN_EMAIL = emailAsal
  })

  const daftar = () =>
    payload.create({
      collection: 'users',
      data: { email: 'baru@contoh.test', password: 'Sandi-baru-9!', nama: 'Sari', role: 'penulis' } as never,
      overrideAccess: true,
    })

  it('mengirim email sekali ke ADMIN_EMAIL dengan subjek yang benar', async () => {
    process.env.ADMIN_EMAIL = 'admin@contoh.test'
    const spy = vi.spyOn(payload, 'sendEmail').mockResolvedValue(undefined as never)
    await daftar()
    await new Promise((r) => setImmediate(r))
    expect(spy).toHaveBeenCalledTimes(1)
    expect(spy.mock.calls[0][0]).toMatchObject({
      to: 'admin@contoh.test',
      subject: 'Pendaftar baru: Sari (penulis)',
    })
  })

  it('tidak mengirim bila ADMIN_EMAIL kosong, pendaftaran tetap berhasil', async () => {
    delete process.env.ADMIN_EMAIL
    const spy = vi.spyOn(payload, 'sendEmail').mockResolvedValue(undefined as never)
    const warn = vi.spyOn(payload.logger, 'warn').mockImplementation(() => payload.logger)
    const u = await daftar()
    expect(u.status).toBe('menunggu')
    expect(spy).not.toHaveBeenCalled()
    expect(warn).toHaveBeenCalled()
  })

  it('kegagalan sendEmail tidak menggagalkan pendaftaran', async () => {
    process.env.ADMIN_EMAIL = 'admin@contoh.test'
    vi.spyOn(payload, 'sendEmail').mockRejectedValue(new Error('smtp mati'))
    const err = vi.spyOn(payload.logger, 'error').mockImplementation(() => payload.logger)
    const u = await daftar()
    await new Promise((r) => setImmediate(r))
    expect(u.status).toBe('menunggu')
    expect(err).toHaveBeenCalled()
  })

  it('sendEmail yang menggantung tidak menahan pendaftaran', async () => {
    process.env.ADMIN_EMAIL = 'admin@contoh.test'
    vi.spyOn(payload, 'sendEmail').mockReturnValue(new Promise(() => {}) as never)
    const u = await daftar()
    expect(u.status).toBe('menunggu')
  }, 10_000)

  it('tidak mengirim untuk akun yang dibuat langsung disetujui', async () => {
    process.env.ADMIN_EMAIL = 'admin@contoh.test'
    const spy = vi.spyOn(payload, 'sendEmail').mockResolvedValue(undefined as never)
    await buatUser(payload, { role: 'penulis' })
    expect(spy).not.toHaveBeenCalled()
  })
})
