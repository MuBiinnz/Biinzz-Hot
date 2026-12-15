import type { Payload, RequiredDataFromCollectionSlug } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import { whereCari } from '@/domain/editorial/cari'
import { ambilDaftarArtikel } from '@/lib/berita/query'

import { getTestPayload } from './helpers'

let payload: Payload

async function artikel(data: Record<string, unknown>) {
  return payload.create({
    collection: 'articles',
    overrideAccess: true,
    data: data as RequiredDataFromCollectionSlug<'articles'>,
  })
}

const judulHasil = async (q: string) =>
  (await ambilDaftarArtikel({ halaman: 1, where: whereCari(q) })).artikel.map((a) => a.title)

beforeAll(async () => {
  payload = await getTestPayload()
  await artikel({ title: 'Zentrix Rilis Musim Baru', status: 'published' })
  await artikel({
    title: 'Kabar Konsol Mingguan',
    excerpt: 'Ringkasan: zentrix memperbarui server.',
    status: 'published',
  })
  await artikel({ title: 'Zentrix Bocoran Draft', status: 'draft' })
})

describe('pencarian artikel', () => {
  it('cocok di judul atau ringkasan, tanpa beda huruf besar/kecil', async () => {
    const hasil = await judulHasil('ZENTRIX')
    expect(hasil).toEqual(
      expect.arrayContaining(['Zentrix Rilis Musim Baru', 'Kabar Konsol Mingguan']),
    )
  })

  it('draft tidak pernah muncul', async () => {
    expect(await judulHasil('zentrix')).not.toContain('Zentrix Bocoran Draft')
  })

  it('kata kunci tanpa kecocokan menghasilkan daftar kosong', async () => {
    expect(await judulHasil('qwxyz-tidak-ada')).toEqual([])
  })

  it('karakter khusus SQL tidak membuat galat', async () => {
    await expect(judulHasil("zen'trix%_\\")).resolves.toBeDefined()
  })
})
