import type { Payload, RequiredDataFromCollectionSlug } from 'payload'
import sharp from 'sharp'
import { beforeAll, describe, expect, it } from 'vitest'

import { KUNCI_SLOT } from '@/domain/iklan/konstanta'
import { pastikanSlotIklan } from '@/lib/iklan/slot'
import type { User } from '@/payload-types'

import { buatPengguna, getTestPayload } from './helpers'

let payload: Payload
let admin: User
let editor: User
let editorIklan: User
let kontributorIklan: User
let idGambar: number

const MULAI = '2027-01-01T00:00:00.000Z'
const SELESAI = '2027-02-01T00:00:00.000Z'

async function buatPengiklan(oleh: User, nama = 'PT Uji Iklan') {
  return payload.create({
    collection: 'advertisers',
    overrideAccess: false,
    user: oleh,
    data: { companyName: nama, contactName: 'Kontak Uji', email: 'iklan@test.local' } as never,
  })
}

async function buatKampanye(
  oleh: User,
  data: Partial<RequiredDataFromCollectionSlug<'campaigns'>>,
) {
  return payload.create({
    collection: 'campaigns',
    overrideAccess: false,
    user: oleh,
    data: {
      name: 'Kampanye uji',
      startAt: MULAI,
      endAt: SELESAI,
      agreedPrice: 1_000_000,
      ...data,
    } as RequiredDataFromCollectionSlug<'campaigns'>,
  })
}

const namaField = (fields: readonly unknown[]): string[] =>
  fields.flatMap((f) => {
    const x = f as { name?: string; fields?: unknown[]; flattenedFields?: unknown[] }
    return [x.name ?? '', ...namaField(x.flattenedFields ?? x.fields ?? [])]
  })

beforeAll(async () => {
  payload = await getTestPayload()
  await buatPengguna(payload, 'super-admin')
  admin = await buatPengguna(payload, 'admin')
  editor = await buatPengguna(payload, 'editor')
  editorIklan = await buatPengguna(payload, 'editor', { canManageAds: true })
  kontributorIklan = await buatPengguna(payload, 'contributor', { canManageAds: true })
  const png = await sharp({ create: { width: 20, height: 20, channels: 3, background: '#111' } })
    .png()
    .toBuffer()
  idGambar = (
    await payload.create({
      collection: 'media',
      overrideAccess: true,
      data: { alt: 'Uji iklan' },
      file: { data: png, mimetype: 'image/png', name: 'iklan.png', size: png.length },
    })
  ).id
})

describe('ADS-01 slot iklan', () => {
  it('slot dari kode dibuat saat Payload mulai, dan tidak dibuat ulang', async () => {
    const { docs } = await payload.find({ collection: 'ad-slots', overrideAccess: true })
    expect(docs.map((d) => d.key).sort()).toEqual([...KUNCI_SLOT].sort())
    expect(await pastikanSlotIklan(payload)).toBe(0)
  })

  it('slot tidak bisa dibuat atau dihapus lewat API; pengelola iklan bisa mematikannya', async () => {
    await expect(
      payload.create({
        collection: 'ad-slots',
        overrideAccess: false,
        user: admin,
        data: { key: 'beranda-atas', placement: 'x', format: 'banner', width: 1, height: 1 },
      }),
    ).rejects.toThrow()
    const slot = (await payload.find({ collection: 'ad-slots', overrideAccess: true })).docs[0]
    await expect(
      payload.delete({ collection: 'ad-slots', id: slot.id, overrideAccess: false, user: admin }),
    ).rejects.toThrow()
    const mati = await payload.update({
      collection: 'ad-slots',
      id: slot.id,
      overrideAccess: false,
      user: editorIklan,
      data: { enabled: false },
    })
    expect(mati.enabled).toBe(false)
    await payload.update({
      collection: 'ad-slots',
      id: slot.id,
      overrideAccess: true,
      data: { enabled: true },
    })
  })
})

describe('ADS-01 akses iklan', () => {
  it('editor tanpa flag dan contributor (walau ber-flag) tidak bisa membaca atau membuat', async () => {
    for (const u of [editor, kontributorIklan]) {
      await expect(buatPengiklan(u)).rejects.toThrow()
      await expect(
        payload.find({ collection: 'campaigns', overrideAccess: false, user: u }),
      ).rejects.toThrow()
      await expect(
        payload.find({ collection: 'ad-creatives', overrideAccess: false, user: u }),
      ).rejects.toThrow()
    }
    await expect(
      payload.find({ collection: 'advertisers', overrideAccess: false }),
    ).rejects.toThrow()
  })

  it('admin dan editor ber-flag bisa mengelola pengiklan, kampanye, creative', async () => {
    for (const u of [admin, editorIklan]) {
      const p = await buatPengiklan(u)
      const k = await buatKampanye(u, { advertiser: p.id })
      const c = await payload.create({
        collection: 'ad-creatives',
        overrideAccess: false,
        user: u,
        data: {
          campaign: k.id,
          name: 'Banner uji',
          format: 'banner',
          media: idGambar,
          destinationUrl: 'https://contoh.test/promo',
          altText: 'Promo uji',
        } as never,
      })
      expect(c.sponsorLabel).toBe('Iklan')
      expect(c.approvalStatus).toBe('menunggu')
    }
  })
})

describe('ADS-01 validasi kampanye & creative', () => {
  it('tanggal selesai sebelum/sama dengan mulai ditolak', async () => {
    const p = await buatPengiklan(admin)
    await expect(buatKampanye(admin, { advertiser: p.id, endAt: MULAI })).rejects.toThrow(/Selesai/)
    await expect(
      buatKampanye(admin, { advertiser: p.id, endAt: '2026-12-01T00:00:00.000Z' }),
    ).rejects.toThrow()
  })

  it('harga dan pembayaran harus rupiah bulat; tidak ada field kartu', async () => {
    const p = await buatPengiklan(admin)
    await expect(buatKampanye(admin, { advertiser: p.id, agreedPrice: 10.5 })).rejects.toThrow()
    await expect(
      buatKampanye(admin, {
        advertiser: p.id,
        payments: [{ amount: 0, paidAt: MULAI, method: 'transfer', status: 'lunas' }],
      }),
    ).rejects.toThrow()
    const semua = namaField(payload.collections.campaigns.config.fields)
    expect(semua.filter((n) => /card|kartu|cvv|cvc|expir/i.test(n))).toEqual([])
  })

  it('status dan alasan tidak bisa diisi lewat create/update biasa', async () => {
    const p = await buatPengiklan(admin)
    const k = await buatKampanye(admin, {
      advertiser: p.id,
      status: 'active',
      statusReason: 'curang',
    })
    expect(k.status).toBe('draft')
    expect(k.statusReason ?? null).toBeNull()
    const u = await payload.update({
      collection: 'campaigns',
      id: k.id,
      overrideAccess: false,
      user: admin,
      data: { name: 'Ganti nama', status: 'scheduled' },
    })
    expect(u.name).toBe('Ganti nama')
    expect(u.status).toBe('draft')
  })

  it('creative: URL harus https, bobot 1–10, alt wajib', async () => {
    const p = await buatPengiklan(admin)
    const k = await buatKampanye(admin, { advertiser: p.id })
    const dasar = {
      campaign: k.id,
      name: 'C',
      format: 'banner' as const,
      media: idGambar,
      destinationUrl: 'https://contoh.test',
      altText: 'Alt',
    }
    const buat = (d: Record<string, unknown>) =>
      payload.create({
        collection: 'ad-creatives',
        overrideAccess: false,
        user: admin,
        data: { ...dasar, ...d } as RequiredDataFromCollectionSlug<'ad-creatives'>,
      })
    await expect(buat({ destinationUrl: 'http://contoh.test' })).rejects.toThrow(/URL tujuan/)
    await expect(buat({ destinationUrl: 'javascript:alert(1)' })).rejects.toThrow()
    await expect(buat({ weight: 11 })).rejects.toThrow()
    await expect(buat({ altText: '' })).rejects.toThrow()
    expect((await buat({ weight: 10 })).weight).toBe(10)
  })
})

describe('ADS-01 hapus aman & audit pembayaran', () => {
  it('pengiklan berkampanye dan kampanye ber-creative tidak bisa dihapus', async () => {
    const p = await buatPengiklan(admin)
    const k = await buatKampanye(admin, { advertiser: p.id })
    const c = await payload.create({
      collection: 'ad-creatives',
      overrideAccess: true,
      data: {
        campaign: k.id,
        name: 'C',
        format: 'banner',
        media: idGambar,
        destinationUrl: 'https://contoh.test',
        altText: 'Alt',
      } as never,
    })
    await expect(
      payload.delete({ collection: 'advertisers', id: p.id, overrideAccess: false, user: admin }),
    ).rejects.toThrow(/nonaktif/)
    await expect(
      payload.delete({ collection: 'campaigns', id: k.id, overrideAccess: false, user: admin }),
    ).rejects.toThrow(/creative/)
    await payload.delete({ collection: 'ad-creatives', id: c.id, overrideAccess: true })
    await payload.delete({ collection: 'campaigns', id: k.id, overrideAccess: false, user: admin })
    await payload.delete({
      collection: 'advertisers',
      id: p.id,
      overrideAccess: false,
      user: admin,
    })
  })

  it('kampanye yang bukan draf tidak bisa dihapus', async () => {
    const p = await buatPengiklan(admin)
    const k = await buatKampanye(admin, { advertiser: p.id })
    await payload.update({
      collection: 'campaigns',
      id: k.id,
      overrideAccess: true,
      context: { transisi: true },
      data: { status: 'cancelled', statusReason: 'uji' },
    })
    await expect(
      payload.delete({ collection: 'campaigns', id: k.id, overrideAccess: false, user: admin }),
    ).rejects.toThrow(/draf/)
  })

  it('perubahan pembayaran dicatat ke audit tanpa nomor referensi', async () => {
    const p = await buatPengiklan(admin)
    const k = await buatKampanye(admin, { advertiser: p.id })
    await payload.update({
      collection: 'campaigns',
      id: k.id,
      overrideAccess: false,
      user: admin,
      data: {
        payments: [
          {
            amount: 400_000,
            paidAt: MULAI,
            method: 'transfer',
            reference: 'TRX-RAHASIA',
            status: 'lunas',
          },
          { amount: 100_000, paidAt: MULAI, method: 'tunai', status: 'menunggu' },
        ],
      },
    })
    const { docs } = await payload.find({
      collection: 'audit-logs',
      overrideAccess: true,
      where: {
        and: [
          { action: { equals: 'kampanye.pembayaran' } },
          { entityId: { equals: String(k.id) } },
        ],
      },
    })
    expect(docs).toHaveLength(1)
    expect(docs[0].meta).toEqual({ entri: 2, totalLunas: 400_000, agreedPrice: 1_000_000 })
    expect(JSON.stringify(docs[0])).not.toContain('TRX-RAHASIA')
    // Simpan ulang tanpa perubahan pembayaran: tidak ada audit baru.
    await payload.update({
      collection: 'campaigns',
      id: k.id,
      overrideAccess: false,
      user: admin,
      data: { name: 'Nama baru' },
    })
    const ulang = await payload.count({
      collection: 'audit-logs',
      overrideAccess: true,
      where: {
        and: [
          { action: { equals: 'kampanye.pembayaran' } },
          { entityId: { equals: String(k.id) } },
        ],
      },
    })
    expect(ulang.totalDocs).toBe(1)
  })
})
