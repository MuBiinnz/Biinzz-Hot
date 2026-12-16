import config from '@payload-config'
import { getPayload } from 'payload'

import { isCreativeEligible, pilihBerbobot, type KandidatTayang } from '@/domain/iklan/eligibilitas'
import type { FormatIklan, KunciSlot, StatusKampanye } from '@/domain/iklan/konstanta'
import { buatToken } from '@/domain/iklan/metrik'
import { denganCache } from '@/lib/cache'
import { rahasiaTokenIklan } from '@/lib/env'
import { logger } from '@/lib/logger'
import { halamanTerbit } from '@/lib/perusahaan/query'
import type { Media } from '@/payload-types'

/** Data iklan yang boleh sampai ke halaman publik (tanpa harga, pembayaran, atau data pengiklan). */
export interface IklanTayang {
  creativeId: number
  campaignId: number
  slotId: number
  slotKey: KunciSlot
  width: number
  height: number
  gambar: string
  alt: string
  label: string
  destinationUrl: string
  weight: number
  /** Token HMAC untuk impresi dan klik, berlaku 30 menit sejak dipilih (TDD §6.4). */
  token: string
  /** Halaman kebijakan iklan sudah terbit: label sponsor diberi tautan ke sana. */
  kebijakan: boolean
}

interface DataSlot {
  adsEnabled: boolean
  slot: KandidatTayang['slot'] & { key: KunciSlot; width: number; height: number }
  kandidat: (Omit<IklanTayang, 'token' | 'kebijakan'> & {
    campaign: KandidatTayang['campaign']
    creative: KandidatTayang['creative']
  })[]
}

const id = (r: unknown) => Number(typeof r === 'object' && r ? (r as { id: unknown }).id : r)

/**
 * Kandidat iklan satu slot, di-cache bertag `konten`. Waktu SENGAJA tidak disaring di sini: periode
 * kampanye dicek saat render, jadi cache 60 detik tidak bisa menayangkan iklan yang sudah lewat.
 */
const bacaKandidatSlot = denganCache(
  'iklan-slot',
  async (key: KunciSlot): Promise<DataSlot | null> => {
    const payload = await getPayload({ config })
    const pengaturan = await payload.findGlobal({ slug: 'site-settings', depth: 0 })
    const { docs: slots } = await payload.find({
      collection: 'ad-slots',
      overrideAccess: true,
      depth: 0,
      limit: 1,
      where: { key: { equals: key } },
    })
    const slot = slots[0]
    if (!slot) return null
    const dataSlot: DataSlot['slot'] = {
      id: slot.id,
      key,
      enabled: slot.enabled,
      format: slot.format as FormatIklan,
      width: slot.width,
      height: slot.height,
    }
    if (!pengaturan.adsEnabled || !slot.enabled) {
      return { adsEnabled: !!pengaturan.adsEnabled, slot: dataSlot, kandidat: [] }
    }
    const { docs: kampanye } = await payload.find({
      collection: 'campaigns',
      overrideAccess: true,
      depth: 0,
      pagination: false,
      select: { status: true, startAt: true, endAt: true, slots: true },
      where: {
        and: [{ status: { in: ['scheduled', 'active'] } }, { slots: { contains: slot.id } }],
      },
    })
    if (kampanye.length === 0) return { adsEnabled: true, slot: dataSlot, kandidat: [] }
    const peta = new Map(kampanye.map((k) => [k.id, k]))
    const { docs: creatives } = await payload.find({
      collection: 'ad-creatives',
      overrideAccess: true,
      depth: 1,
      pagination: false,
      where: {
        and: [
          { campaign: { in: [...peta.keys()] } },
          { approvalStatus: { equals: 'disetujui' } },
          { format: { equals: slot.format } },
        ],
      },
    })
    const kandidat: DataSlot['kandidat'] = []
    for (const c of creatives) {
      const k = peta.get(id(c.campaign))
      const media = typeof c.media === 'object' ? (c.media as Media) : null
      if (!k || !media?.url) continue
      kandidat.push({
        creativeId: c.id,
        campaignId: k.id,
        slotId: slot.id,
        slotKey: key,
        width: slot.width,
        height: slot.height,
        gambar: media.url,
        alt: c.altText,
        label: c.sponsorLabel || 'Iklan',
        destinationUrl: c.destinationUrl,
        weight: c.weight,
        campaign: {
          status: k.status as StatusKampanye,
          startAt: k.startAt,
          endAt: k.endAt,
          slots: (k.slots ?? []).map(id),
        },
        creative: {
          approvalStatus: c.approvalStatus,
          format: c.format as FormatIklan,
          media: { url: media.url },
        },
      })
    }
    return { adsEnabled: true, slot: dataSlot, kandidat }
  },
)

/**
 * Iklan terpilih untuk slot `key` saat `now` (TDD §6.3), atau null bila tidak ada yang eligible.
 * Galat apa pun = tanpa iklan: iklan tidak boleh merusak halaman.
 */
export async function ambilIklanSlot(
  key: KunciSlot,
  now: Date = new Date(),
  acak: number = Math.random(),
): Promise<IklanTayang | null> {
  try {
    const data = await bacaKandidatSlot(key)
    if (!data) return null
    const eligible = data.kandidat.filter((k) =>
      isCreativeEligible(
        {
          adsEnabled: data.adsEnabled,
          slot: data.slot,
          campaign: k.campaign,
          creative: k.creative,
        },
        now,
      ),
    )
    const pilih = pilihBerbobot(eligible, acak)
    if (!pilih) return null
    const { campaign: _k, creative: _c, ...publik } = pilih
    const token = buatToken(
      {
        creativeId: publik.creativeId,
        campaignId: publik.campaignId,
        slotKey: publik.slotKey,
        issuedAt: now.getTime(),
      },
      rahasiaTokenIklan(),
    )
    const kebijakan = (await halamanTerbit()).has('kebijakan-iklan')
    return { ...publik, token, kebijakan }
  } catch (err) {
    logger.error('iklan slot gagal dimuat', { slot: key, err })
    return null
  }
}
