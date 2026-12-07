import config from '@payload-config'
import { getPayload } from 'payload'
import type { Artikel, JenisProduk, Produk, User } from '@/payload-types'

// Semua pembacaan memakai overrideAccess bawaan Local API, jadi filter status ditulis eksplisit.
const TERBIT = { equals: 'terbit' } as const

const FIELD_PUBLIK_USER = { nama: true, slug: true, foto: true, namaStudio: true, bio: true } as const

export type DeveloperPublik = Pick<User, 'id' | 'nama' | 'slug' | 'foto' | 'namaStudio' | 'bio'>

const publik = (u: DeveloperPublik): DeveloperPublik => ({
  id: u.id,
  nama: u.nama,
  slug: u.slug,
  foto: u.foto,
  namaStudio: u.namaStudio,
  bio: u.bio,
})

export type ProdukPublik = Omit<Produk, 'pemilik'> & { pemilik: DeveloperPublik | null }

const rapikanProduk = (p: Produk): ProdukPublik => ({
  ...p,
  pemilik: typeof p.pemilik === 'object' && p.pemilik ? publik(p.pemilik) : null,
})

const ambilPayload = () => getPayload({ config })

export async function ambilProdukUnggulan(limit: number): Promise<ProdukPublik[]> {
  const payload = await ambilPayload()
  const { docs } = await payload.find({
    collection: 'produk',
    where: { and: [{ status: TERBIT }, { unggulan: { equals: true } }] },
    sort: '-createdAt',
    limit,
    depth: 1,
    populate: { users: FIELD_PUBLIK_USER },
  })
  return docs.map(rapikanProduk)
}

export async function ambilJenisProduk(): Promise<JenisProduk[]> {
  const payload = await ambilPayload()
  const { docs } = await payload.find({ collection: 'jenis-produk', sort: 'createdAt', limit: 50, depth: 0 })
  return docs
}

export async function ambilProduk(opsi: { jenis?: string } = {}): Promise<ProdukPublik[]> {
  const payload = await ambilPayload()
  const { docs } = await payload.find({
    collection: 'produk',
    where: {
      and: [{ status: TERBIT }, ...(opsi.jenis ? [{ 'jenis.slug': { equals: opsi.jenis } }] : [])],
    },
    sort: '-createdAt',
    limit: 100,
    depth: 1,
    populate: { users: FIELD_PUBLIK_USER },
  })
  return docs.map(rapikanProduk)
}

export async function ambilProdukBySlug(slug: string): Promise<ProdukPublik | null> {
  const payload = await ambilPayload()
  const { docs } = await payload.find({
    collection: 'produk',
    where: { and: [{ slug: { equals: slug } }, { status: TERBIT }] },
    limit: 1,
    depth: 2,
    populate: { users: FIELD_PUBLIK_USER },
  })
  return docs[0] ? rapikanProduk(docs[0]) : null
}

export async function ambilDeveloperBySlug(
  slug: string,
): Promise<{ developer: DeveloperPublik; produk: ProdukPublik[] } | null> {
  const payload = await ambilPayload()
  const { docs } = await payload.find({
    collection: 'users',
    where: { and: [{ slug: { equals: slug } }, { role: { equals: 'developer' } }, { status: { equals: 'disetujui' } }] },
    limit: 1,
    depth: 1,
    select: FIELD_PUBLIK_USER,
  })
  const user = docs[0]
  if (!user) return null
  const { docs: produk } = await payload.find({
    collection: 'produk',
    where: { and: [{ pemilik: { equals: user.id } }, { status: TERBIT }] },
    sort: '-createdAt',
    limit: 100,
    depth: 1,
    populate: { users: FIELD_PUBLIK_USER },
  })
  return { developer: publik(user), produk: produk.map(rapikanProduk) }
}

export async function ambilArtikelTerbaru(limit: number): Promise<Artikel[]> {
  const payload = await ambilPayload()
  const { docs } = await payload.find({
    collection: 'artikel',
    where: { status: TERBIT },
    sort: '-tanggalTerbit',
    limit,
    depth: 1,
    select: { judul: true, slug: true, sampul: true, ringkasan: true, tanggalTerbit: true },
  })
  return docs as Artikel[]
}
