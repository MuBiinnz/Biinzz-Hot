import { sql } from '@payloadcms/db-postgres'
import type { Payload } from 'payload'
import sharp from 'sharp'
import { beforeAll, describe, expect, it } from 'vitest'

import { bacaLaporanKampanye } from '@/lib/iklan/laporan'
import type { AdCreative, AdSlot, Campaign, User } from '@/payload-types'

import { buatPengguna, getTestPayload } from './helpers'

// ADS-05: laporan kampanye. Kampanye uji berstatus draf dengan periode lampau,
// sehingga tidak pernah tayang dan tidak mengganggu test iklan lain di DB bersama.

let payload: Payload
let admin: User
let editorIklan: User
let editorBiasa: User
let kontributorIklan: User
let kampanye: Campaign
let kampanyeLain: Campaign
let creativeA: AdCreative
let creativeB: AdCreative
let creativeKosong: AdCreative
let slotAtas: AdSlot
let slotTengah: AdSlot

const NOW = new Date('2026-12-10T05:00:00.000Z')
let nomor = 0

async function sisip(
  c: AdCreative,
  k: Campaign,
  slot: AdSlot,
  jenis: 'impression' | 'click',
  waktu: string,
  jumlah = 1,
) {
  for (let i = 0; i < jumlah; i++) {
    nomor += 1
    await payload.db.drizzle.execute(sql`
      insert into ad_events (creative_id, campaign_id, slot_id, type, occurred_at, dedupe_key)
      values (${c.id}, ${k.id}, ${slot.id}, ${jenis}, ${waktu}, ${`laporan-${Date.now()}-${nomor}`})`)
  }
}

const laporan = (opsi: Partial<Parameters<typeof bacaLaporanKampanye>[0]> = {}) =>
  bacaLaporanKampanye({ payload, user: admin, idKampanye: kampanye.id, now: NOW, ...opsi })

beforeAll(async () => {
  payload = await getTestPayload()
  await buatPengguna(payload, 'super-admin')
  admin = await buatPengguna(payload, 'admin')
  editorIklan = await buatPengguna(payload, 'editor', { canManageAds: true })
  editorBiasa = await buatPengguna(payload, 'editor')
  kontributorIklan = await buatPengguna(payload, 'contributor', { canManageAds: true })

  const slot = async (key: AdSlot['key']) =>
    (
      await payload.find({
        collection: 'ad-slots',
        overrideAccess: true,
        where: { key: { equals: key } },
      })
    ).docs[0]
  slotAtas = await slot('beranda-atas')
  slotTengah = await slot('artikel-tengah')

  const png = await sharp({ create: { width: 10, height: 10, channels: 3, background: '#00a' } })
    .png()
    .toBuffer()
  const media = await payload.create({
    collection: 'media',
    overrideAccess: true,
    data: { alt: 'Uji laporan' },
    file: { data: png, mimetype: 'image/png', name: 'laporan.png', size: png.length },
  })
  const pengiklan = await payload.create({
    collection: 'advertisers',
    overrideAccess: true,
    data: { companyName: 'PT Laporan', contactName: 'L', email: 'laporan@test.local' } as never,
  })
  const buatKampanye = (nama: string) =>
    payload.create({
      collection: 'campaigns',
      overrideAccess: true,
      data: {
        advertiser: pengiklan.id,
        name: nama,
        // 1 Des 00.00 WIB s.d. 4 Des 00.00 WIB → hari laporan 1–3 Des.
        startAt: '2026-11-30T17:00:00.000Z',
        endAt: '2026-12-03T17:00:00.000Z',
        agreedPrice: 0,
        slots: [slotAtas.id],
      } as never,
    })
  kampanye = await buatKampanye('Kampanye laporan')
  kampanyeLain = await buatKampanye('Kampanye laporan lain')
  const buatCreative = (k: Campaign, nama: string) =>
    payload.create({
      collection: 'ad-creatives',
      overrideAccess: true,
      data: {
        campaign: k.id,
        name: nama,
        format: 'banner',
        media: media.id,
        destinationUrl: 'https://tujuan.test/laporan',
        altText: 'Alt',
      } as never,
    })
  creativeA = await buatCreative(kampanye, 'Banner A')
  creativeB = await buatCreative(kampanye, 'Banner B')
  creativeKosong = await buatCreative(kampanye, 'Banner belum tayang')
  const creativeLain = await buatCreative(kampanyeLain, 'Milik kampanye lain')

  // 1 Des WIB (16.59.59 UTC = 23.59.59 WIB) dan 2 Des WIB (17.00 UTC = 00.00 WIB).
  await sisip(creativeA, kampanye, slotAtas, 'impression', '2026-12-01T16:59:59.000Z', 4)
  await sisip(creativeA, kampanye, slotAtas, 'click', '2026-12-01T16:59:59.000Z', 1)
  await sisip(creativeA, kampanye, slotAtas, 'impression', '2026-12-01T17:00:00.000Z', 2)
  await sisip(creativeB, kampanye, slotTengah, 'impression', '2026-12-03T03:00:00.000Z', 2)
  await sisip(creativeB, kampanye, slotTengah, 'click', '2026-12-03T03:00:00.000Z', 1)
  // Di luar rentang bawaan (sebelum mulai) dan milik kampanye lain: tidak boleh ikut.
  await sisip(creativeA, kampanye, slotAtas, 'impression', '2026-11-30T16:59:59.000Z', 7)
  await sisip(creativeLain, kampanyeLain, slotAtas, 'impression', '2026-12-02T03:00:00.000Z', 9)
})

describe('laporan kampanye: akses', () => {
  it('tanpa sesi 401; contributor (walau flag) dan editor tanpa flag 403', async () => {
    expect(await laporan({ user: null })).toMatchObject({ ok: false, status: 401 })
    expect(await laporan({ user: kontributorIklan })).toMatchObject({ ok: false, status: 403 })
    expect(await laporan({ user: editorBiasa })).toMatchObject({ ok: false, status: 403 })
  })

  it('editor dengan canManageAds dan admin boleh', async () => {
    expect(await laporan({ user: editorIklan })).toMatchObject({ ok: true })
    expect(await laporan({ user: admin })).toMatchObject({ ok: true })
  })

  it('id salah atau tidak ada = 404; rentang salah = 400', async () => {
    expect(await laporan({ idKampanye: 'abc' })).toMatchObject({ ok: false, status: 404 })
    expect(await laporan({ idKampanye: 99_999_999 })).toMatchObject({ ok: false, status: 404 })
    expect(await laporan({ dari: '2026-12-05', sampai: '2026-12-01' })).toMatchObject({
      ok: false,
      status: 400,
    })
    expect(await laporan({ dari: '1-12-2026' })).toMatchObject({ ok: false, status: 400 })
  })
})

describe('laporan kampanye: angka', () => {
  it('rentang bawaan = periode kampanye; batas hari mengikuti WIB', async () => {
    const h = await laporan()
    if (!h.ok) throw new Error(h.pesan)
    const l = h.laporan
    expect([l.dari, l.sampai]).toEqual(['2026-12-01', '2026-12-03'])
    expect(l.total).toEqual({ impresi: 8, klik: 2, ctr: 0.25 })
    expect(l.perHari.map((d) => [d.tanggal, d.impresi, d.klik])).toEqual([
      ['2026-12-01', 4, 1],
      ['2026-12-02', 2, 0],
      ['2026-12-03', 2, 1],
    ])
  })

  it('per creative (termasuk yang belum tayang) dan per slot', async () => {
    const h = await laporan()
    if (!h.ok) throw new Error(h.pesan)
    expect(h.laporan.perCreative.map((c) => [c.id, c.impresi, c.klik, c.ctr])).toEqual([
      [creativeA.id, 6, 1, 1 / 6],
      [creativeB.id, 2, 1, 0.5],
      [creativeKosong.id, 0, 0, 0],
    ])
    // Slot kampanye selalu tampil; slot lain hanya karena punya event.
    expect(h.laporan.perSlot.map((s) => [s.id, s.impresi, s.klik])).toEqual([
      [slotAtas.id, 6, 1],
      [slotTengah.id, 2, 1],
    ])
    expect(h.laporan.perSlot[0].nama).toBe(slotAtas.placement)
  })

  it('rentang khusus menyaring event, termasuk yang sebelum kampanye mulai', async () => {
    const h = await laporan({ dari: '2026-11-30', sampai: '2026-12-01' })
    if (!h.ok) throw new Error(h.pesan)
    expect(h.laporan.total).toMatchObject({ impresi: 11, klik: 1 })
    const satuHari = await laporan({ dari: '2026-12-02', sampai: '2026-12-02' })
    expect(satuHari.ok && satuHari.laporan.total).toEqual({ impresi: 2, klik: 0, ctr: 0 })
  })

  it('kampanye tanpa event: semua nol, CTR 0', async () => {
    const kosong = await payload.create({
      collection: 'campaigns',
      overrideAccess: true,
      data: {
        advertiser: kampanye.advertiser,
        name: 'Kampanye laporan kosong',
        startAt: '2026-12-05T00:00:00.000Z',
        endAt: '2026-12-06T00:00:00.000Z',
        agreedPrice: 0,
      } as never,
    })
    const h = await laporan({ idKampanye: kosong.id })
    if (!h.ok) throw new Error(h.pesan)
    expect(h.laporan.total).toEqual({ impresi: 0, klik: 0, ctr: 0 })
    expect(h.laporan.perCreative).toEqual([])
    expect(h.laporan.perSlot).toEqual([])
    expect(h.laporan.perHari).toHaveLength(2)
  })
})
