import type { Payload, RequiredDataFromCollectionSlug } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import { ANTREAN_JADWAL } from '@/jobs'
import { terbitkanJadwalJatuhTempo } from '@/lib/editorial/jadwal'
import type { Article, User } from '@/payload-types'

import { buatPengguna, getTestPayload } from './helpers'

let payload: Payload
let editor: User

const menit = (n: number) => new Date(Date.now() + n * 60_000).toISOString()

/** Artikel terjadwal disiapkan lewat jalur sistem (status tidak bisa diatur pengguna). */
const terjadwal = (judul: string, publishAt: string): Promise<Article> =>
  payload.create({
    collection: 'articles',
    overrideAccess: true,
    data: {
      title: judul,
      author: editor.id,
      status: 'scheduled',
      publishAt,
    } as RequiredDataFromCollectionSlug<'articles'>,
  })

const status = async (a: Article) =>
  (await payload.findByID({ collection: 'articles', id: a.id, overrideAccess: true })).status

beforeAll(async () => {
  payload = await getTestPayload()
  // Pengguna pertama di DB kosong otomatis menjadi super-admin; buat dulu agar peran lain sesuai.
  await buatPengguna(payload, 'super-admin')
  editor = await buatPengguna(payload, 'editor')
})

describe('terbitkanJadwalJatuhTempo', () => {
  it('hanya artikel yang jadwalnya tiba yang menjadi published, dengan riwayat oleh sistem', async () => {
    const lewat = await terjadwal('Jadwal lewat', menit(-10))
    const nanti = await terjadwal('Jadwal nanti', menit(60))

    const hasil = await terbitkanJadwalJatuhTempo(payload)
    expect(hasil.diterbitkan).toBeGreaterThanOrEqual(1)
    expect(hasil.gagal).toBe(0)
    expect(await status(lewat)).toBe('published')
    expect(await status(nanti)).toBe('scheduled')

    const { docs } = await payload.find({
      collection: 'editorial-reviews',
      overrideAccess: true,
      where: { article: { equals: lewat.id } },
      depth: 0,
    })
    expect(docs).toHaveLength(1)
    expect(docs[0]).toMatchObject({ fromStatus: 'scheduled', toStatus: 'published' })
    expect(docs[0].actor ?? null).toBeNull()

    // Putaran berikutnya tidak memproses ulang yang sudah terbit.
    const ulang = await terbitkanJadwalJatuhTempo(payload)
    expect(ulang).toEqual({ diterbitkan: 0, gagal: 0 })
  })

  it('jadwal tepat sama dengan waktu job = terbit', async () => {
    const tepat = new Date(Date.now() + 5 * 60_000)
    const a = await terjadwal('Jadwal tepat', tepat.toISOString())
    await terbitkanJadwalJatuhTempo(payload, new Date(tepat.getTime() - 1))
    expect(await status(a)).toBe('scheduled')
    await terbitkanJadwalJatuhTempo(payload, tepat)
    expect(await status(a)).toBe('published')
  })
})

describe('job rapikanJadwalArtikel', () => {
  it('terdaftar dengan jadwal 5 menit dan bisa dijalankan dari antrean', async () => {
    const task = payload.config.jobs.tasks?.find((t) => t.slug === 'rapikanJadwalArtikel')
    expect(task?.schedule?.[0]).toMatchObject({ cron: '0 */5 * * * *', queue: ANTREAN_JADWAL })

    const a = await terjadwal('Lewat antrean', menit(-1))
    await payload.jobs.queue({ task: 'rapikanJadwalArtikel', input: {}, queue: ANTREAN_JADWAL })
    await payload.jobs.run({ queue: ANTREAN_JADWAL })
    expect(await status(a)).toBe('published')
  })

  it('menjalankan job lewat API hanya untuk admin+', async () => {
    const kontributor = await buatPengguna(payload, 'contributor')
    const admin = await buatPengguna(payload, 'admin')
    const run = payload.config.jobs.access?.run
    const req = (user: User) => ({ req: { user } }) as never
    expect(editor.role).toBe('editor')
    expect(await run?.(req(kontributor))).toBe(false)
    expect(await run?.(req(editor))).toBe(false)
    expect(await run?.(req(admin))).toBe(true)
  })
})
