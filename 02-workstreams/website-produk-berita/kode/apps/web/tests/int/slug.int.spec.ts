import { beforeEach, describe, expect, it } from 'vitest'
import { bersihkan, buatUser, getTestPayload } from '../helpers/payload'
import { buatSlug } from '@/lib/slug'
import { seedJenisProduk } from '@/collections/JenisProduk'

describe('buatSlug', () => {
  it('mengubah teks menjadi slug ASCII berhuruf kecil', () => {
    expect(buatSlug('Review Game: Seru & Lucu!')).toBe('review-game-seru-lucu')
    expect(buatSlug('  Café Ñandú  ')).toBe('cafe-nandu')
  })
})

describe('slug unik', () => {
  beforeEach(async () => {
    await bersihkan(await getTestPayload())
  })

  it('dua kategori bernama Game mendapat game dan game-2', async () => {
    const payload = await getTestPayload()
    const admin = await buatUser(payload, { role: 'admin' })
    const a = await payload.create({ collection: 'kategori', data: { nama: 'Game' }, user: admin, overrideAccess: false })
    const b = await payload.create({ collection: 'kategori', data: { nama: 'Game' }, user: admin, overrideAccess: false })
    expect(a.slug).toBe('game')
    expect(b.slug).toBe('game-2')
  })

  it('update tidak mengubah slug sendiri menjadi bentrok', async () => {
    const payload = await getTestPayload()
    const admin = await buatUser(payload, { role: 'admin' })
    const a = await payload.create({ collection: 'kategori', data: { nama: 'Game' }, user: admin, overrideAccess: false })
    const u = await payload.update({ collection: 'kategori', id: a.id, data: { nama: 'Game Baru' }, user: admin, overrideAccess: false })
    expect(u.slug).toBe('game')
  })

  it('kategori hanya bisa ditulis admin', async () => {
    const payload = await getTestPayload()
    const penulis = await buatUser(payload, { role: 'penulis' })
    await expect(
      payload.create({ collection: 'kategori', data: { nama: 'X' }, user: penulis, overrideAccess: false }),
    ).rejects.toThrow()
  })

  it('users mendapat slug unik dari nama', async () => {
    const payload = await getTestPayload()
    const a = await buatUser(payload, { role: 'penulis', nama: 'Budi Santoso' })
    const b = await buatUser(payload, { role: 'penulis', nama: 'Budi Santoso' })
    expect(a.slug).toBe('budi-santoso')
    expect(b.slug).toBe('budi-santoso-2')
  })

  it('seed jenis produk idempoten: dua kali tetap 4 dokumen', async () => {
    const payload = await getTestPayload()
    await seedJenisProduk(payload)
    await seedJenisProduk(payload)
    const hasil = await payload.find({ collection: 'jenis-produk', limit: 10, sort: 'slug' })
    expect(hasil.totalDocs).toBe(4)
    expect(hasil.docs.map((d) => d.slug).sort()).toEqual(['game', 'lainnya', 'template', 'website-aplikasi'])
  })
})
