import type { Access, CollectionConfig } from 'payload'

import { isAktif, type PenggunaAkses } from '@/access/peran'
import { JENIS_NOTIFIKASI } from '@/domain/editorial/notifikasi'

const pengguna = (u: unknown) => u as PenggunaAkses | null

/** Hanya penerima yang bisa membaca dan menandai dibaca (TDD §4.1). */
const milikPenerima: Access = ({ req: { user } }) => {
  const u = pengguna(user)
  return isAktif(u) ? { recipient: { equals: u.id } } : false
}

const tetap = { update: () => false }

/** Notifikasi in-app. Dibuat hanya oleh sistem (endpoint transisi); penerima hanya bisa mengisi `readAt`. */
export const Notifications: CollectionConfig = {
  slug: 'notifications',
  labels: { singular: 'Notifikasi', plural: 'Notifikasi' },
  admin: {
    group: 'Sistem',
    useAsTitle: 'message',
    defaultColumns: ['message', 'readAt', 'createdAt'],
    hidden: true,
  },
  defaultSort: '-createdAt',
  access: {
    read: milikPenerima,
    update: milikPenerima,
    create: () => false,
    delete: () => false,
  },
  indexes: [{ fields: ['recipient', 'readAt', 'createdAt'] }],
  fields: [
    {
      name: 'recipient',
      label: 'Penerima',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      access: tetap,
    },
    {
      name: 'type',
      label: 'Jenis',
      type: 'select',
      options: [...JENIS_NOTIFIKASI],
      required: true,
      access: tetap,
    },
    { name: 'message', label: 'Pesan', type: 'text', required: true, access: tetap },
    { name: 'link', label: 'Tautan', type: 'text', access: tetap },
    { name: 'readAt', label: 'Dibaca pada', type: 'date' },
  ],
}
