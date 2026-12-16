import { createLocalReq, type Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import type { StatusKampanye } from '@/domain/iklan/konstanta'
import { jalankanTransisiKampanye, rapikanStatusKampanye } from '@/lib/iklan/transisi-kampanye'
import type { Campaign, User } from '@/payload-types'

import { buatPengguna, getTestPayload } from './helpers'

let payload: Payload
let admin: User
let editor: User
let editorIklan: User
let kontributor: User
let idPengiklan: number
let idSlot: number

const JAM = 60 * 60 * 1000

async function kampanye(data: Partial<Campaign> = {}): Promise<Campaign> {
  return payload.create({
    collection: 'campaigns',
    overrideAccess: true,
    data: {
      advertiser: idPengiklan,
      name: 'Kampanye transisi',
      startAt: new Date(Date.now() + JAM).toISOString(),
      endAt: new Date(Date.now() + 48 * JAM).toISOString(),
      agreedPrice: 500_000,
      slots: [idSlot],
      ...data,
    } as never,
  })
}

/** Menyetel status langsung (persiapan skenario), melewati endpoint. */
const setel = (k: Campaign, status: StatusKampanye) =>
  payload.update({
    collection: 'campaigns',
    id: k.id,
    overrideAccess: true,
    context: { transisi: true },
    data: { status },
  })

async function transisi(
  oleh: User | null,
  k: Pick<Campaign, 'id'>,
  ke: StatusKampanye,
  opsi: { reason?: string; override?: boolean } = {},
) {
  const req = await createLocalReq(oleh ? { user: oleh } : {}, payload)
  return jalankanTransisiKampanye({ req, idKampanye: k.id, ke, ...opsi })
}

const auditKampanye = async (k: Pick<Campaign, 'id'>) =>
  (
    await payload.find({
      collection: 'audit-logs',
      overrideAccess: true,
      sort: 'createdAt',
      where: {
        and: [{ action: { equals: 'kampanye.transisi' } }, { entityId: { equals: String(k.id) } }],
      },
    })
  ).docs

beforeAll(async () => {
  payload = await getTestPayload()
  await buatPengguna(payload, 'super-admin')
  admin = await buatPengguna(payload, 'admin')
  editor = await buatPengguna(payload, 'editor')
  editorIklan = await buatPengguna(payload, 'editor', { canManageAds: true })
  kontributor = await buatPengguna(payload, 'contributor', { canManageAds: true })
  idPengiklan = (
    await payload.create({
      collection: 'advertisers',
      overrideAccess: true,
      data: { companyName: 'PT Transisi', contactName: 'K', email: 'k@test.local' } as never,
    })
  ).id
  idSlot = (
    await payload.find({
      collection: 'ad-slots',
      overrideAccess: true,
      where: { key: { equals: 'beranda-atas' } },
    })
  ).docs[0].id
})

describe('ADS-02 transisi kampanye', () => {
  it('alur normal sampai terjadwal; setiap langkah tercatat di audit', async () => {
    const k = await kampanye({
      payments: [
        { amount: 500_000, paidAt: new Date().toISOString(), method: 'transfer', status: 'lunas' },
      ],
    })
    for (const ke of ['submitted', 'under_review', 'awaiting_payment', 'scheduled'] as const) {
      const r = await transisi(editorIklan, k, ke)
      expect(r.ok, `${ke}: ${r.ok ? '' : r.reason}`).toBe(true)
    }
    const akhir = await payload.findByID({
      collection: 'campaigns',
      id: k.id,
      overrideAccess: true,
    })
    expect(akhir.status).toBe('scheduled')
    expect(akhir.statusReason ?? null).toBeNull()
    const log = await auditKampanye(k)
    expect(log.map((l) => (l.meta as { ke: string }).ke)).toEqual([
      'submitted',
      'under_review',
      'awaiting_payment',
      'scheduled',
    ])
    expect(
      log.every((l) => (typeof l.actor === 'object' ? l.actor?.id : l.actor) === editorIklan.id),
    ).toBe(true)
  })

  it('pengajuan tanpa slot ditolak', async () => {
    const k = await kampanye({ slots: [] })
    expect(await transisi(admin, k, 'submitted')).toMatchObject({ ok: false, kode: 'syarat' })
  })

  it('pembayaran kurang: ditolak tanpa override; override + alasan tercatat', async () => {
    const k = await kampanye({
      payments: [
        { amount: 100_000, paidAt: new Date().toISOString(), method: 'tunai', status: 'lunas' },
      ],
    })
    await setel(k, 'awaiting_payment')
    expect(await transisi(admin, k, 'scheduled')).toMatchObject({ ok: false, kode: 'syarat' })
    expect(await transisi(admin, k, 'scheduled', { override: true })).toMatchObject({ ok: false })
    const r = await transisi(admin, k, 'scheduled', { override: true, reason: 'Termin kedua' })
    expect(r).toMatchObject({
      ok: true,
      kampanye: { status: 'scheduled', statusReason: 'Override pembayaran: Termin kedua' },
    })
    const [log] = await auditKampanye(k)
    expect(log.meta).toMatchObject({ override: true, totalLunas: 100_000, agreedPrice: 500_000 })
  })

  it('editor tanpa flag, contributor, dan tanpa sesi ditolak; ID tak ada = 404', async () => {
    const k = await kampanye()
    expect(await transisi(editor, k, 'submitted')).toMatchObject({ kode: 'wewenang' })
    expect(await transisi(kontributor, k, 'submitted')).toMatchObject({ kode: 'wewenang' })
    expect(await transisi(null, k, 'submitted')).toMatchObject({ kode: 'sesi' })
    expect(await transisi(admin, { id: 999_999 }, 'submitted')).toMatchObject({
      kode: 'tidak_ditemukan',
    })
    const tetap = await payload.findByID({
      collection: 'campaigns',
      id: k.id,
      overrideAccess: true,
    })
    expect(tetap.status).toBe('draft')
  })

  it('jeda wajib alasan; lanjut hanya dalam periode', async () => {
    const k = await kampanye({ startAt: new Date(Date.now() - JAM).toISOString() })
    await setel(k, 'active')
    expect(await transisi(admin, k, 'paused', { reason: ' ' })).toMatchObject({ kode: 'syarat' })
    expect(await transisi(admin, k, 'paused', { reason: 'Materi diganti' })).toMatchObject({
      ok: true,
      kampanye: { status: 'paused', statusReason: 'Materi diganti' },
    })
    expect(await transisi(admin, k, 'active')).toMatchObject({
      ok: true,
      kampanye: { status: 'active', statusReason: null },
    })
  })

  it('dua transisi bersamaan atas kampanye yang sama: hanya satu berhasil', async () => {
    const k = await kampanye()
    await setel(k, 'under_review')
    // Dua pengelola menyetujui kampanye yang sama sekaligus: yang kedua harus membaca status baru.
    const hasil = await Promise.all([
      transisi(admin, k, 'awaiting_payment'),
      transisi(editorIklan, k, 'awaiting_payment'),
    ])
    expect(hasil.filter((r) => r.ok)).toHaveLength(1)
    expect(hasil.filter((r) => !r.ok)[0]).toMatchObject({ kode: 'tidak_sah' })
    expect(await auditKampanye(k)).toHaveLength(1)
  })

  it('update biasa tidak bisa mengubah status (hanya lewat transisi)', async () => {
    const k = await kampanye()
    const u = await payload.update({
      collection: 'campaigns',
      id: k.id,
      overrideAccess: false,
      user: admin,
      data: { status: 'active', statusReason: 'curang' },
    })
    expect(u.status).toBe('draft')
  })
})

describe('ADS-02 job perapian status', () => {
  it('terjadwal yang mulai → tayang; yang lewat → selesai; aktor sistem', async () => {
    const mulai = await kampanye({ startAt: new Date(Date.now() - JAM).toISOString() })
    const lewat = await kampanye({
      startAt: new Date(Date.now() - 3 * JAM).toISOString(),
      endAt: new Date(Date.now() - JAM).toISOString(),
    })
    const belum = await kampanye()
    for (const k of [mulai, lewat, belum]) await setel(k, 'scheduled')

    const hasil = await rapikanStatusKampanye(payload)
    expect(hasil.diaktifkan).toBeGreaterThanOrEqual(1)
    expect(hasil.diselesaikan).toBeGreaterThanOrEqual(1)
    const status = async (k: Campaign) =>
      (await payload.findByID({ collection: 'campaigns', id: k.id, overrideAccess: true })).status
    expect(await status(mulai)).toBe('active')
    expect(await status(lewat)).toBe('completed')
    expect(await status(belum)).toBe('scheduled')
    const [log] = await auditKampanye(lewat)
    expect(log.actor ?? null).toBeNull()
    expect(log.meta).toMatchObject({ dari: 'scheduled', ke: 'completed' })
  })
})
