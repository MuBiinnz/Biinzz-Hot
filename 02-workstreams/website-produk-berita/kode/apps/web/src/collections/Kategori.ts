import type { CollectionConfig } from 'payload'
import { isAdmin, sembunyikanDariKontributor } from '@/access'
import type { User } from '@/payload-types'
import { fieldSlug } from '@/lib/slug'

const hanyaAdmin = ({ req: { user } }: { req: { user: unknown } }) => isAdmin(user as User | null)

export const Kategori: CollectionConfig = {
  slug: 'kategori',
  labels: { singular: 'Kategori', plural: 'Kategori' },
  admin: { useAsTitle: 'nama', hidden: sembunyikanDariKontributor },
  access: {
    read: () => true,
    create: hanyaAdmin,
    update: hanyaAdmin,
    delete: hanyaAdmin,
  },
  fields: [{ name: 'nama', type: 'text', required: true }, fieldSlug('nama')],
}
