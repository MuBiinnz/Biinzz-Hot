import { sql } from '@payloadcms/db-postgres'
import type { Payload } from 'payload'
import sharp from 'sharp'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { MASA_TOKEN_MS, PembatasEvent, buatToken } from '@/domain/iklan/metrik'
import { rahasiaTokenIklan } from '@/lib/env'
import { catatEvent } from '@/lib/iklan/event'
import type { AdCreative, Campaign, User } from '@/payload-types'

import { buatPengguna, getTestPayload } from './helpers'

let payload: Payload
let admin: User
let kontributor: User
let kampanye: Campaign
let creative: AdCreative
let creativeLain: AdCreative
let rahasia: string

const JAM = 60 * 60 * 1000
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'

const token = (
  c: Pick<AdCreative, 'id'> = creative,
  k: Pick<Campaign, 'id'> = kampanye,
  t = Date.now(),
) =>
  buatToken({ creativeId: c.id, campaignId: k.id, slotKey: 'artikel-tengah', issuedAt: t }, rahasia)

let nomorIp = 0
/** IP unik per test agar dedupe antar test tidak saling memengaruhi. */
const ipBaru = () => `10.0.${Math.floor(++nomorIp / 250)}.${nomorIp % 250}`

const catat = (
  jenis: 'impression' | 'click',
  opsi: Partial<Parameters<typeof catatEvent>[1]> = {},
) =>
  catatEvent(jenis, {
    payload,
    token: token(),
    ip: '10.9.9.9',
    userAgent: UA,
    rahasia,
    pembatasEvent: new PembatasEvent(),
    ...opsi,
  })

const jumlahEvent = async (c: Pick<AdCreative, 'id'> = creative) =>
  (
    await payload.count({
      collection: 'ad-events',
      overrideAccess: true,
      where: { creative: { equals: c.id } },
    })
  ).totalDocs

beforeAll(async () => {
  payload = await getTestPayload()
  rahasia = rahasiaTokenIklan()
  await buatPengguna(payload, 'super-admin')
  admin = await buatPengguna(payload, 'admin')
  kontributor = await buatPengguna(payload, 'contributor', { canManageAds: true })
  const slot = (
    await payload.find({
      collection: 'ad-slots',
      overrideAccess: true,
      where: { key: { equals: 'artikel-tengah' } },
    })
  ).docs[0]
  const png = await sharp({ create: { width: 10, height: 10, channels: 3, background: '#0a0' } })
    .png()
    .toBuffer()
  const media = await payload.create({
    collection: 'media',
    overrideAccess: true,
    data: { alt: 'Uji event' },
    file: { data: png, mimetype: 'image/png', name: 'event.png', size: png.length },
  })
  const pengiklan = await payload.create({
    collection: 'advertisers',
    overrideAccess: true,
    data: { companyName: 'PT Event', contactName: 'K', email: 'event@test.local' } as never,
  })
  const buatKampanye = (nama: string) =>
    payload.create({
      collection: 'campaigns',
      overrideAccess: true,
      data: {
        advertiser: pengiklan.id,
        name: nama,
        startAt: new Date(Date.now() - JAM).toISOString(),
        endAt: new Date(Date.now() + JAM).toISOString(),
        agreedPrice: 0,
        slots: [slot.id],
      } as never,
    })
  kampanye = await buatKampanye('Kampanye event')
  const kampanyeLain = await buatKampanye('Kampanye lain')
  const buatCreative = (k: Campaign) =>
    payload.create({
      collection: 'ad-creatives',
      overrideAccess: true,
      data: {
        campaign: k.id,
        name: 'C',
        format: 'in-article',
        media: media.id,
        destinationUrl: 'https://tujuan.test/promo',
        altText: 'Alt',
        approvalStatus: 'disetujui',
      } as never,
    })
  creative = await buatCreative(kampanye)
  creativeLain = await buatCreative(kampanyeLain)
})

beforeEach(async () => {
  await payload.update({
    collection: 'campaigns',
    id: kampanye.id,
    overrideAccess: true,
    context: { transisi: true },
    data: { status: 'active' },
  })
})

// Slot `artikel-tengah` dipakai agar kampanye uji ini tidak ikut tayang di test slot lain (DB bersama).
afterAll(async () => {
  await payload.update({
    collection: 'campaigns',
    where: { name: { in: ['Kampanye event', 'Kampanye lain'] } },
    overrideAccess: true,
    context: { transisi: true },
    data: { status: 'cancelled' },
  })
})

describe('ADS-04 pencatatan event', () => {
  it('impresi dicatat sekali per pengunjung per jendela; pengunjung lain dihitung terpisah', async () => {
    const awal = await jumlahEvent()
    const ip = ipBaru()
    expect(await catat('impression', { ip })).toMatchObject({ status: 'dicatat' })
    expect(await catat('impression', { ip })).toMatchObject({ status: 'duplikat' })
    expect(await catat('impression', { ip: ipBaru() })).toMatchObject({ status: 'dicatat' })
    expect(await jumlahEvent()).toBe(awal + 2)
  })

  it('event duplikat bersamaan tetap hanya tersimpan satu (ON CONFLICT)', async () => {
    const awal = await jumlahEvent()
    const ip = ipBaru()
    const hasil = await Promise.all(Array.from({ length: 5 }, () => catat('impression', { ip })))
    expect(hasil.filter((h) => h.status === 'dicatat')).toHaveLength(1)
    expect(await jumlahEvent()).toBe(awal + 1)
  })

  it('klik dicatat terpisah dari impresi dan membawa URL tujuan dari DB', async () => {
    const ip = ipBaru()
    await catat('impression', { ip })
    expect(await catat('click', { ip })).toEqual({
      status: 'dicatat',
      destinationUrl: 'https://tujuan.test/promo',
    })
  })

  it('token palsu ditolak tanpa tujuan; token kedaluwarsa ditolak tetapi tetap punya tujuan', async () => {
    const awal = await jumlahEvent()
    const [data, sig] = token().split('.')
    expect(await catat('click', { token: `${data}.${sig.slice(1)}x` })).toEqual({
      status: 'ditolak',
      alasan: 'token',
      destinationUrl: undefined,
    })
    expect(
      await catat('click', {
        token: buatToken(
          {
            creativeId: creative.id,
            campaignId: kampanye.id,
            slotKey: 'artikel-tengah',
            issuedAt: Date.now(),
          },
          'rahasia-lain-'.repeat(4),
        ),
      }),
    ).toMatchObject({ alasan: 'token' })
    const lama = token(creative, kampanye, Date.now() - MASA_TOKEN_MS - 1000)
    expect(await catat('click', { token: lama, ip: ipBaru() })).toEqual({
      status: 'ditolak',
      alasan: 'kedaluwarsa',
      destinationUrl: 'https://tujuan.test/promo',
    })
    expect(await jumlahEvent()).toBe(awal)
  })

  it('bot dan user-agent kosong ditolak', async () => {
    for (const userAgent of ['Googlebot/2.1 (+http://www.google.com/bot.html)', '', null]) {
      expect(await catat('impression', { userAgent, ip: ipBaru() })).toMatchObject({
        status: 'ditolak',
        alasan: 'bot',
      })
    }
  })

  it('rate limit per pengunjung', async () => {
    const pembatasEvent = new PembatasEvent(2)
    const ip = ipBaru()
    expect((await catat('impression', { ip, pembatasEvent })).status).toBe('dicatat')
    expect((await catat('click', { ip, pembatasEvent })).status).toBe('dicatat')
    expect(await catat('impression', { ip, pembatasEvent })).toMatchObject({ alasan: 'batas' })
  })

  it('creative yang bukan milik kampanye di token ditolak', async () => {
    expect(
      await catat('impression', { token: token(creativeLain, kampanye), ip: ipBaru() }),
    ).toMatchObject({ status: 'ditolak', alasan: 'tidak_valid' })
  })

  it('kampanye dijeda / di luar periode → ditolak', async () => {
    await payload.update({
      collection: 'campaigns',
      id: kampanye.id,
      overrideAccess: true,
      context: { transisi: true },
      data: { status: 'paused' },
    })
    expect(await catat('impression', { ip: ipBaru() })).toMatchObject({ alasan: 'luar_periode' })
  })

  it('baris event tidak menyimpan IP, user-agent, atau hash pengunjung', async () => {
    await catat('impression', { ip: '203.0.113.77' })
    const { rows } = (await payload.db.drizzle.execute(
      sql`select * from ad_events order by id desc limit 1`,
    )) as { rows: Record<string, unknown>[] }
    expect(Object.keys(rows[0]).sort()).toEqual(
      [
        'campaign_id',
        'created_at',
        'creative_id',
        'dedupe_key',
        'id',
        'occurred_at',
        'slot_id',
        'type',
        'updated_at',
      ].sort(),
    )
    expect(JSON.stringify(rows[0])).not.toContain('203.0.113.77')
  })
})

describe('ADS-04 akses ad-events', () => {
  it('hanya pengelola iklan yang membaca; tidak ada yang bisa membuat atau menghapus lewat API', async () => {
    expect(
      (await payload.find({ collection: 'ad-events', overrideAccess: false, user: admin }))
        .totalDocs,
    ).toBeGreaterThan(0)
    await expect(
      payload.find({ collection: 'ad-events', overrideAccess: false, user: kontributor }),
    ).rejects.toThrow()
    await expect(
      payload.create({
        collection: 'ad-events',
        overrideAccess: false,
        user: admin,
        data: {
          creative: creative.id,
          campaign: kampanye.id,
          slot: 1,
          type: 'click',
          occurredAt: new Date().toISOString(),
          dedupeKey: 'palsu',
        },
      }),
    ).rejects.toThrow()
  })

  it('creative yang sudah punya event tidak bisa dihapus', async () => {
    await expect(
      payload.delete({
        collection: 'ad-creatives',
        id: creative.id,
        overrideAccess: false,
        user: admin,
      }),
    ).rejects.toThrow(/laporan/)
  })
})
