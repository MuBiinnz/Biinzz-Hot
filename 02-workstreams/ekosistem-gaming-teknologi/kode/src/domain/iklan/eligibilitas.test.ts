import { describe, expect, it } from 'vitest'

import { isCreativeEligible, pilihBerbobot, type KandidatTayang } from './eligibilitas'

// 2027-01-10 00:00 WIB = 2027-01-09 17:00 UTC.
const MULAI = '2027-01-09T17:00:00.000Z'
const SELESAI = '2027-01-19T17:00:00.000Z'

const dasar = (): KandidatTayang => ({
  adsEnabled: true,
  slot: { id: 1, enabled: true, format: 'banner' },
  campaign: { status: 'active', startAt: MULAI, endAt: SELESAI, slots: [1, 2] },
  creative: {
    approvalStatus: 'disetujui',
    format: 'banner',
    media: { url: '/api/media/file/a.png' },
  },
})
const DALAM = new Date('2027-01-12T00:00:00Z')

type Ubah = (k: KandidatTayang) => void

describe('isCreativeEligible', () => {
  it('semua syarat terpenuhi → tayang (status scheduled juga dihitung)', () => {
    expect(isCreativeEligible(dasar(), DALAM)).toBe(true)
    const k = dasar()
    k.campaign.status = 'scheduled'
    expect(isCreativeEligible(k, DALAM)).toBe(true)
  })

  const tidak: [string, Ubah][] = [
    ['kill switch mati', (k) => (k.adsEnabled = false)],
    ['slot mati', (k) => (k.slot.enabled = false)],
    ['slot tidak dipilih kampanye', (k) => (k.campaign.slots = [2])],
    ['format tidak cocok', (k) => (k.creative.format = 'sidebar')],
    ['creative menunggu', (k) => (k.creative.approvalStatus = 'menunggu')],
    ['creative ditolak', (k) => (k.creative.approvalStatus = 'ditolak')],
    ['media hilang', (k) => (k.creative.media = null)],
    ['tanggal rusak', (k) => (k.campaign.startAt = 'bukan')],
    ...(
      [
        'draft',
        'submitted',
        'under_review',
        'awaiting_payment',
        'paused',
        'completed',
        'rejected',
        'cancelled',
      ] as const
    ).map((s): [string, Ubah] => [`kampanye ${s}`, (k) => (k.campaign.status = s)]),
  ]
  for (const [nama, ubah] of tidak) {
    it(`tidak tayang: ${nama}`, () => {
      const k = dasar()
      ubah(k)
      expect(isCreativeEligible(k, DALAM)).toBe(false)
    })
  }

  it('tepi periode: tepat mulai tayang, sedetik sebelumnya tidak; tepat selesai sudah tidak', () => {
    const k = dasar()
    expect(isCreativeEligible(k, new Date(MULAI))).toBe(true)
    expect(isCreativeEligible(k, new Date(new Date(MULAI).getTime() - 1000))).toBe(false)
    expect(isCreativeEligible(k, new Date(new Date(SELESAI).getTime() - 1))).toBe(true)
    expect(isCreativeEligible(k, new Date(SELESAI))).toBe(false)
  })

  it('zona waktu: tanggal ber-offset +07:00 sama dengan UTC-nya', () => {
    const k = dasar()
    k.campaign.startAt = '2027-01-10T00:00:00+07:00'
    expect(isCreativeEligible(k, new Date('2027-01-09T16:59:59Z'))).toBe(false)
    expect(isCreativeEligible(k, new Date('2027-01-09T17:00:00Z'))).toBe(true)
  })
})

describe('pilihBerbobot', () => {
  const a = { id: 'a', weight: 1 }
  const b = { id: 'b', weight: 3 }
  it('kosong → null; satu → item itu', () => {
    expect(pilihBerbobot([])).toBeNull()
    expect(pilihBerbobot([a], 0.99)).toBe(a)
  })
  it('acak dipetakan sebanding bobot (a: 1/4, b: 3/4)', () => {
    expect(pilihBerbobot([a, b], 0)).toBe(a)
    expect(pilihBerbobot([a, b], 0.24)).toBe(a)
    expect(pilihBerbobot([a, b], 0.25)).toBe(b)
    expect(pilihBerbobot([a, b], 0.999)).toBe(b)
  })
  it('bobot tidak sah dianggap 1; acak di luar [0,1) dijepit', () => {
    expect(pilihBerbobot([{ weight: 0 }, { weight: 99 }], 0.4)).toEqual({ weight: 0 })
    expect(pilihBerbobot([a, b], 5)).toBe(b)
    expect(pilihBerbobot([a, b], -1)).toBe(a)
  })
  it('distribusi kasar sesuai bobot', () => {
    let nB = 0
    for (let i = 0; i < 1000; i++) if (pilihBerbobot([a, b], i / 1000) === b) nB++
    expect(nB).toBe(750)
  })
})
