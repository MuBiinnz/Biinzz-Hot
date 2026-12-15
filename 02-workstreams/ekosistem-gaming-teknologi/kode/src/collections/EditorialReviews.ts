import type { Access, CollectionConfig } from 'payload'

import { isAktif, isEditorPlus, type PenggunaAkses } from '@/access/peran'
import { STATUS_ARTIKEL } from '@/domain/editorial/artikel'

const pengguna = (u: unknown) => u as PenggunaAkses | null

/** Editor+ semua riwayat; contributor hanya riwayat artikel miliknya (catatan revisi untuknya). */
const bacaReview: Access = ({ req: { user } }) => {
  const u = pengguna(user)
  if (isEditorPlus(u)) return true
  if (!isAktif(u)) return false
  return { 'article.author': { equals: u.id } }
}

const opsiStatus = STATUS_ARTIKEL.map((s) => ({ label: s, value: s }))

/**
 * Riwayat transisi artikel (TDD §4.1). Append-only: dibuat HANYA oleh endpoint transisi
 * (overrideAccess), tidak bisa diubah atau dihapus oleh peran mana pun.
 */
export const EditorialReviews: CollectionConfig = {
  slug: 'editorial-reviews',
  labels: { singular: 'Riwayat editorial', plural: 'Riwayat editorial' },
  admin: {
    group: 'Editorial',
    defaultColumns: ['article', 'fromStatus', 'toStatus', 'actor', 'createdAt'],
    description: 'Catatan setiap perubahan status artikel. Tidak bisa diubah.',
  },
  defaultSort: '-createdAt',
  access: {
    read: bacaReview,
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  indexes: [{ fields: ['article', 'createdAt'] }],
  fields: [
    {
      name: 'article',
      label: 'Artikel',
      type: 'relationship',
      relationTo: 'articles',
      required: true,
    },
    { name: 'actor', label: 'Oleh', type: 'relationship', relationTo: 'users' },
    { name: 'fromStatus', label: 'Dari', type: 'select', options: opsiStatus, required: true },
    { name: 'toStatus', label: 'Ke', type: 'select', options: opsiStatus, required: true },
    { name: 'notes', label: 'Catatan', type: 'textarea' },
  ],
}
