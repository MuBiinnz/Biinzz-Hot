import type { GlobalConfig } from 'payload'
import { isAdmin } from '@/access'
import type { User } from '@/payload-types'

export const Beranda: GlobalConfig = {
  slug: 'beranda',
  label: 'Beranda',
  access: {
    read: () => true,
    update: ({ req: { user } }) => isAdmin(user as User | null),
  },
  fields: [
    { name: 'modelShowcase', type: 'upload', relationTo: 'model-3d', admin: { description: 'Model GLB untuk showcase 3D di beranda.' } },
    { name: 'judulHero', type: 'text', defaultValue: 'Biinzz' },
  ],
}
