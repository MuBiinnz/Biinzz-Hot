// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest'
import type { Payload } from 'payload'
import type { User } from '@/payload-types'
import { bersihkan, buatUser, getTestPayload } from '../helpers/payload'

const PNG_KECIL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC',
  'base64',
)

// GLB minimal: header 12 byte, lalu satu chunk JSON (dipad spasi ke kelipatan 4). Opsional dipad hingga `ukuran`.
const buatGlb = (ukuran = 0, json: unknown = { asset: { version: '2.0' } }, mentah?: string): Buffer => {
  let teks = mentah ?? JSON.stringify(json)
  while (Buffer.byteLength(teks) % 4) teks += ' '
  const isi = Buffer.from(teks, 'utf8')
  const total = Math.max(ukuran, 20 + isi.length)
  const b = Buffer.alloc(total)
  b.write('glTF', 0, 'latin1')
  b.writeUInt32LE(2, 4)
  b.writeUInt32LE(total, 8)
  b.writeUInt32LE(isi.length, 12)
  b.writeUInt32LE(0x4e4f534a, 16)
  isi.copy(b, 20)
  return b
}

const unggahModel = (payload: Payload, user: User | undefined, data: Buffer, name = 'm.glb') =>
  payload.create({
    collection: 'model-3d',
    data: { alt: 'model uji' },
    file: { data, mimetype: 'model/gltf-binary', name, size: data.length },
    user,
    overrideAccess: false,
  })

describe('koleksi model-3d', () => {
  beforeEach(async () => {
    await bersihkan(await getTestPayload())
  })

  it('admin mengunggah GLB valid', async () => {
    const payload = await getTestPayload()
    const admin = await buatUser(payload, { role: 'admin' })
    const doc = await unggahModel(payload, admin, buatGlb())
    expect(doc.alt).toBe('model uji')
    expect(doc.url).toBeTruthy()
  })

  it('developer aktif tidak boleh membuat model-3d', async () => {
    const payload = await getTestPayload()
    const dev = await buatUser(payload, { role: 'developer' })
    await expect(unggahModel(payload, dev, buatGlb())).rejects.toThrow()
  })

  it('PNG berganti nama .glb ditolak', async () => {
    const payload = await getTestPayload()
    const admin = await buatUser(payload, { role: 'admin' })
    await expect(unggahModel(payload, admin, PNG_KECIL, 'palsu.glb')).rejects.toThrow('File harus berupa model GLB.')
  })

  it('GLB dengan uri gambar eksternal ditolak', async () => {
    const payload = await getTestPayload()
    const admin = await buatUser(payload, { role: 'admin' })
    const glb = buatGlb(0, { asset: { version: '2.0' }, images: [{ uri: 'https://contoh.example/a.png' }] })
    await expect(unggahModel(payload, admin, glb)).rejects.toThrow('Model GLB tidak boleh merujuk berkas eksternal.')
  })

  it('GLB dengan uri buffer eksternal ditolak', async () => {
    const payload = await getTestPayload()
    const admin = await buatUser(payload, { role: 'admin' })
    const glb = buatGlb(0, { asset: { version: '2.0' }, buffers: [{ byteLength: 1, uri: 'data.bin' }] })
    await expect(unggahModel(payload, admin, glb)).rejects.toThrow('Model GLB tidak boleh merujuk berkas eksternal.')
  })

  it('GLB dengan uri data: diterima', async () => {
    const payload = await getTestPayload()
    const admin = await buatUser(payload, { role: 'admin' })
    const glb = buatGlb(0, {
      asset: { version: '2.0' },
      images: [{ uri: 'data:image/png;base64,AAAA' }],
      buffers: [{ byteLength: 1, uri: 'data:application/octet-stream;base64,AA==' }],
    })
    const doc = await unggahModel(payload, admin, glb)
    expect(doc.id).toBeTruthy()
  })

  it('GLB dengan chunk JSON rusak ditolak', async () => {
    const payload = await getTestPayload()
    const admin = await buatUser(payload, { role: 'admin' })
    await expect(unggahModel(payload, admin, buatGlb(0, null, '{bukan json'))).rejects.toThrow('File harus berupa model GLB.')
    const tipeSalah = buatGlb()
    tipeSalah.writeUInt32LE(0x004e4942, 16)
    await expect(unggahModel(payload, admin, tipeSalah)).rejects.toThrow('File harus berupa model GLB.')
    const bukanArray = buatGlb(0, { asset: { version: '2.0' }, images: { uri: 'https://contoh.example/a.png' } })
    await expect(unggahModel(payload, admin, bukanArray)).rejects.toThrow('File harus berupa model GLB.')
  })

  it('GLB 15 MB + 1 byte ditolak', async () => {
    const payload = await getTestPayload()
    const admin = await buatUser(payload, { role: 'admin' })
    await expect(unggahModel(payload, admin, buatGlb(15 * 1024 * 1024 + 1))).rejects.toThrow(
      'Ukuran model maksimal 15 MB.',
    )
  })

  it('GLB tepat 15 MB diterima', async () => {
    const payload = await getTestPayload()
    const admin = await buatUser(payload, { role: 'admin' })
    const doc = await unggahModel(payload, admin, buatGlb(15 * 1024 * 1024))
    expect(doc.id).toBeTruthy()
  })

  it('model-3d bisa dibaca anonim', async () => {
    const payload = await getTestPayload()
    const admin = await buatUser(payload, { role: 'admin' })
    const doc = await unggahModel(payload, admin, buatGlb())
    const baca = await payload.findByID({ collection: 'model-3d', id: doc.id, overrideAccess: false })
    expect(baca.id).toBe(doc.id)
  })
})

describe('produk.model3d', () => {
  beforeEach(async () => {
    await bersihkan(await getTestPayload())
  })

  it('developer tidak bisa mengisi model3d di produknya', async () => {
    const payload = await getTestPayload()
    const admin = await buatUser(payload, { role: 'admin' })
    const dev = await buatUser(payload, { role: 'developer' })
    const model = await unggahModel(payload, admin, buatGlb())
    const sampul = await payload.create({
      collection: 'media',
      data: { alt: 's' },
      file: { data: PNG_KECIL, mimetype: 'image/png', name: 's.png', size: PNG_KECIL.length },
      overrideAccess: true,
    })
    const jenis = await payload.create({ collection: 'jenis-produk', data: { nama: 'Game' }, overrideAccess: true })
    const produk = await payload.create({
      collection: 'produk',
      data: { nama: 'Gim Uji', jenis: jenis.id, sampul: sampul.id, pemilik: dev.id, status: 'draf', model3d: model.id },
      user: dev,
      overrideAccess: false,
    })
    expect(produk.model3d ?? null).toBeNull()
    const diperbarui = await payload.update({
      collection: 'produk',
      id: produk.id,
      data: { model3d: model.id },
      user: dev,
      overrideAccess: false,
    })
    expect(diperbarui.model3d ?? null).toBeNull()
  })

  it('admin bisa mengisi model3d', async () => {
    const payload = await getTestPayload()
    const admin = await buatUser(payload, { role: 'admin' })
    const dev = await buatUser(payload, { role: 'developer' })
    const model = await unggahModel(payload, admin, buatGlb())
    const sampul = await payload.create({
      collection: 'media',
      data: { alt: 's' },
      file: { data: PNG_KECIL, mimetype: 'image/png', name: 's.png', size: PNG_KECIL.length },
      overrideAccess: true,
    })
    const jenis = await payload.create({ collection: 'jenis-produk', data: { nama: 'Game' }, overrideAccess: true })
    const produk = await payload.create({
      collection: 'produk',
      data: { nama: 'Gim Uji', jenis: jenis.id, sampul: sampul.id, pemilik: dev.id, status: 'terbit', model3d: model.id },
      user: admin,
      overrideAccess: false,
    })
    expect(typeof produk.model3d === 'object' ? produk.model3d?.id : produk.model3d).toBe(model.id)
  })
})

describe('ambilProdukBySlug', () => {
  beforeEach(async () => {
    await bersihkan(await getTestPayload())
  })

  it('model3d terisi url dan alt', async () => {
    const payload = await getTestPayload()
    const admin = await buatUser(payload, { role: 'admin' })
    const dev = await buatUser(payload, { role: 'developer' })
    const model = await unggahModel(payload, admin, buatGlb())
    const sampul = await payload.create({
      collection: 'media',
      data: { alt: 's' },
      file: { data: PNG_KECIL, mimetype: 'image/png', name: 's.png', size: PNG_KECIL.length },
      overrideAccess: true,
    })
    const jenis = await payload.create({ collection: 'jenis-produk', data: { nama: 'Game' }, overrideAccess: true })
    await payload.create({
      collection: 'produk',
      data: { nama: 'Gim Model', slug: 'gim-model', jenis: jenis.id, sampul: sampul.id, pemilik: dev.id, status: 'terbit', model3d: model.id },
      user: admin,
      overrideAccess: false,
    })
    const { ambilProdukBySlug } = await import('@/lib/data')
    const p = await ambilProdukBySlug('gim-model')
    const m = p?.model3d
    expect(typeof m).toBe('object')
    expect(typeof m === 'object' && m?.url).toMatch(/\/api\/model-3d\/file\//)
    expect(typeof m === 'object' && m?.alt).toBe('model uji')
  })
})

describe('global beranda', () => {
  beforeEach(async () => {
    const payload = await getTestPayload()
    await bersihkan(payload)
    // Global tidak ikut dibersihkan oleh bersihkan(); kembalikan ke bawaan.
    await payload.updateGlobal({ slug: 'beranda', data: { judulHero: 'Biinzz', modelShowcase: null }, overrideAccess: true })
  })

  it('anonim bisa membaca', async () => {
    const payload = await getTestPayload()
    const beranda = await payload.findGlobal({ slug: 'beranda', overrideAccess: false })
    expect(beranda.judulHero).toBe('Biinzz')
  })

  it('non-admin tidak bisa mengubah', async () => {
    const payload = await getTestPayload()
    const dev = await buatUser(payload, { role: 'developer' })
    await expect(
      payload.updateGlobal({ slug: 'beranda', data: { judulHero: 'X' }, user: dev, overrideAccess: false }),
    ).rejects.toThrow()
    await expect(
      payload.updateGlobal({ slug: 'beranda', data: { judulHero: 'X' }, overrideAccess: false }),
    ).rejects.toThrow()
  })

  it('admin bisa mengubah, dan ambilBeranda mengembalikan model', async () => {
    const payload = await getTestPayload()
    const admin = await buatUser(payload, { role: 'admin' })
    const { ambilBeranda } = await import('@/lib/data')
    expect(await ambilBeranda()).toEqual({ judulHero: 'Biinzz', modelShowcase: null })
    const model = await unggahModel(payload, admin, buatGlb())
    await payload.updateGlobal({
      slug: 'beranda',
      data: { judulHero: 'Halo', modelShowcase: model.id },
      user: admin,
      overrideAccess: false,
    })
    const hasil = await ambilBeranda()
    expect(hasil.judulHero).toBe('Halo')
    expect(hasil.modelShowcase?.alt).toBe('model uji')
    expect(hasil.modelShowcase?.url).toBeTruthy()
  })
})

describe('batas ukuran Media tidak bocor dari batas global', () => {
  beforeEach(async () => {
    await bersihkan(await getTestPayload())
  })

  it('media 6 MB tetap ditolak dengan pesan gambar', async () => {
    const payload = await getTestPayload()
    const admin = await buatUser(payload, { role: 'admin' })
    const besar = Buffer.concat([PNG_KECIL, Buffer.alloc(6 * 1024 * 1024)])
    await expect(
      payload.create({
        collection: 'media',
        data: { alt: 'x' },
        file: { data: besar, mimetype: 'image/png', name: 'b.png', size: besar.length },
        user: admin,
        overrideAccess: false,
      }),
    ).rejects.toThrow('Ukuran gambar maksimal 5 MB.')
  })
})
