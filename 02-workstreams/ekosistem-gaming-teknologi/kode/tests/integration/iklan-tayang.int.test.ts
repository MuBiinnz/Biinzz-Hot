import type { Payload } from 'payload'
import sharp from 'sharp'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { StatusKampanye } from '@/domain/iklan/konstanta'
import { ambilIklanSlot } from '@/lib/iklan/tayang'
import type { AdCreative, AdSlot, Campaign } from '@/payload-types'

import { getTestPayload } from './helpers'

let payload: Payload
let slotAtas: AdSlot
let slotSidebar: AdSlot
let kampanye: Campaign
let creative: AdCreative
let idGambar: number

const JAM = 60 * 60 * 1000

const setelKampanye = (data: Partial<Campaign>) =>
  payload.update({
    collection: 'campaigns',
    id: kampanye.id,
    overrideAccess: true,
    context: { transisi: true },
    data,
  })

const setelIklan = (adsEnabled: boolean) =>
  payload.updateGlobal({ slug: 'site-settings', overrideAccess: true, data: { adsEnabled } })

beforeAll(async () => {
  payload = await getTestPayload()
  const slots = (await payload.find({ collection: 'ad-slots', overrideAccess: true })).docs
  slotAtas = slots.find((s) => s.key === 'beranda-atas')!
  slotSidebar = slots.find((s) => s.key === 'artikel-sidebar')!
  const png = await sharp({ create: { width: 97, height: 25, channels: 3, background: '#e33' } })
    .png()
    .toBuffer()
  idGambar = (
    await payload.create({
      collection: 'media',
      overrideAccess: true,
      data: { alt: 'Banner uji tayang' },
      file: { data: png, mimetype: 'image/png', name: 'tayang.png', size: png.length },
    })
  ).id
  const pengiklan = await payload.create({
    collection: 'advertisers',
    overrideAccess: true,
    data: { companyName: 'PT Tayang', contactName: 'K', email: 'tayang@test.local' } as never,
  })
  kampanye = await payload.create({
    collection: 'campaigns',
    overrideAccess: true,
    data: {
      advertiser: pengiklan.id,
      name: 'Kampanye tayang',
      startAt: new Date(Date.now() - JAM).toISOString(),
      endAt: new Date(Date.now() + JAM).toISOString(),
      agreedPrice: 9_000_000,
      slots: [slotAtas.id],
      payments: [
        {
          amount: 9_000_000,
          paidAt: new Date().toISOString(),
          method: 'transfer',
          reference: 'REF-RAHASIA',
          status: 'lunas',
        },
      ],
    } as never,
  })
  creative = await payload.create({
    collection: 'ad-creatives',
    overrideAccess: true,
    data: {
      campaign: kampanye.id,
      name: 'Banner tayang',
      format: 'banner',
      media: idGambar,
      destinationUrl: 'https://pengiklan.test/promo',
      altText: 'Promo uji tayang',
      approvalStatus: 'disetujui',
    } as never,
  })
})

beforeEach(async () => {
  await setelIklan(true)
  await setelKampanye({
    status: 'active',
    startAt: new Date(Date.now() - JAM).toISOString(),
    endAt: new Date(Date.now() + JAM).toISOString(),
    slots: [slotAtas.id],
  })
  await payload.update({
    collection: 'ad-slots',
    id: slotAtas.id,
    overrideAccess: true,
    data: { enabled: true },
  })
  await payload.update({
    collection: 'ad-creatives',
    id: creative.id,
    overrideAccess: true,
    data: { approvalStatus: 'disetujui', format: 'banner' },
  })
})

afterAll(async () => {
  await setelIklan(false)
  await setelKampanye({ status: 'cancelled', statusReason: 'selesai uji' })
})

describe('ADS-03 iklan tayang', () => {
  it('label ditautkan ke kebijakan iklan hanya bila halamannya terbit (ADS-06)', async () => {
    expect((await ambilIklanSlot('beranda-atas'))?.kebijakan).toBe(false)
    const halaman = await payload.create({
      collection: 'pages',
      overrideAccess: true,
      data: { title: 'Kebijakan Iklan', slug: 'kebijakan-iklan', published: true } as never,
    })
    try {
      expect((await ambilIklanSlot('beranda-atas'))?.kebijakan).toBe(true)
      await payload.update({
        collection: 'pages',
        id: halaman.id,
        overrideAccess: true,
        data: { published: false } as never,
      })
      expect((await ambilIklanSlot('beranda-atas'))?.kebijakan).toBe(false)
    } finally {
      await payload.delete({ collection: 'pages', id: halaman.id, overrideAccess: true })
    }
  })

  it('kampanye aktif + creative disetujui → tayang, hanya data publik', async () => {
    const iklan = await ambilIklanSlot('beranda-atas')
    expect(iklan).toMatchObject({
      creativeId: creative.id,
      campaignId: kampanye.id,
      slotKey: 'beranda-atas',
      width: 970,
      height: 250,
      alt: 'Promo uji tayang',
      label: 'Iklan',
      destinationUrl: 'https://pengiklan.test/promo',
    })
    expect(iklan?.gambar).toMatch(/^\/api\/media\/file\//)
    expect(Object.keys(iklan!).sort()).toEqual(
      [
        'alt',
        'campaignId',
        'creativeId',
        'destinationUrl',
        'gambar',
        'height',
        'kebijakan',
        'label',
        'slotId',
        'slotKey',
        'token',
        'weight',
        'width',
      ].sort(),
    )
    expect(JSON.stringify(iklan)).not.toMatch(/REF-RAHASIA|9000000|PT Tayang/)
  })

  it('slot yang tidak dipilih kampanye tidak menayangkan apa pun', async () => {
    expect(await ambilIklanSlot('artikel-sidebar')).toBeNull()
    expect(slotSidebar.format).toBe('sidebar')
  })

  const kasus: [string, () => Promise<unknown>][] = [
    ['kill switch mati', () => setelIklan(false)],
    [
      'slot dimatikan',
      () =>
        payload.update({
          collection: 'ad-slots',
          id: slotAtas.id,
          overrideAccess: true,
          data: { enabled: false },
        }),
    ],
    [
      'creative belum disetujui',
      () =>
        payload.update({
          collection: 'ad-creatives',
          id: creative.id,
          overrideAccess: true,
          data: { approvalStatus: 'menunggu' },
        }),
    ],
    [
      'format creative tidak cocok dengan slot',
      () =>
        payload.update({
          collection: 'ad-creatives',
          id: creative.id,
          overrideAccess: true,
          data: { format: 'sidebar' },
        }),
    ],
    [
      'periode belum mulai',
      () =>
        setelKampanye({
          startAt: new Date(Date.now() + JAM).toISOString(),
          endAt: new Date(Date.now() + 2 * JAM).toISOString(),
        }),
    ],
    [
      'periode sudah lewat',
      () =>
        setelKampanye({
          startAt: new Date(Date.now() - 2 * JAM).toISOString(),
          endAt: new Date(Date.now() - JAM).toISOString(),
        }),
    ],
    ...(
      [
        'draft',
        'awaiting_payment',
        'paused',
        'completed',
        'rejected',
        'cancelled',
      ] as StatusKampanye[]
    ).map((status): [string, () => Promise<unknown>] => [
      `kampanye ${status}`,
      () => setelKampanye({ status }),
    ]),
  ]
  for (const [nama, siapkan] of kasus) {
    it(`tidak tayang: ${nama}`, async () => {
      await siapkan()
      expect(await ambilIklanSlot('beranda-atas')).toBeNull()
    })
  }

  it('kampanye terjadwal yang periodenya berjalan tetap tayang tanpa menunggu job', async () => {
    await setelKampanye({ status: 'scheduled' })
    expect(await ambilIklanSlot('beranda-atas')).not.toBeNull()
  })
})
