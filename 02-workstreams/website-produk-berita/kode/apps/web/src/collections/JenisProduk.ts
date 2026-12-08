import type { CollectionConfig, Payload } from 'payload'
import { isAdmin, sembunyikanDariKontributor } from '@/access'
import type { User } from '@/payload-types'
import { fieldSlug } from '@/lib/slug'

const hanyaAdmin = ({ req: { user } }: { req: { user: unknown } }) => isAdmin(user as User | null)

export const JenisProduk: CollectionConfig = {
  slug: 'jenis-produk',
  labels: { singular: 'Jenis Produk', plural: 'Jenis Produk' },
  admin: { useAsTitle: 'nama', hidden: sembunyikanDariKontributor },
  access: {
    read: () => true,
    create: hanyaAdmin,
    update: hanyaAdmin,
    delete: hanyaAdmin,
  },
  fields: [{ name: 'nama', type: 'text', required: true }, fieldSlug('nama')],
}

const BAWAAN = [
  { nama: 'Game', slug: 'game' },
  { nama: 'Website/Aplikasi', slug: 'website-aplikasi' },
  { nama: 'Template', slug: 'template' },
  { nama: 'Lainnya', slug: 'lainnya' },
]

export async function seedJenisProduk(payload: Payload): Promise<void> {
  for (const item of BAWAAN) {
    const ada = await payload.count({
      collection: 'jenis-produk',
      where: { slug: { equals: item.slug } },
      overrideAccess: true,
    })
    if (ada.totalDocs === 0) {
      await payload.create({ collection: 'jenis-produk', data: item, overrideAccess: true })
    }
  }
}
