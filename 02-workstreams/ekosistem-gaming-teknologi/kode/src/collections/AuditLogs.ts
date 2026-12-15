import type { CollectionConfig } from 'payload'

import { kelolaAdminPlus } from '@/access/perusahaan'

/**
 * Jejak audit (TDD §8). Append-only: hanya sistem (overrideAccess) yang menulis,
 * hanya admin+ yang membaca. `meta` tidak boleh berisi rahasia atau data pribadi.
 */
export const AuditLogs: CollectionConfig = {
  slug: 'audit-logs',
  labels: { singular: 'Log audit', plural: 'Log audit' },
  admin: {
    group: 'Sistem',
    useAsTitle: 'action',
    defaultColumns: ['action', 'entityType', 'entityId', 'actor', 'createdAt'],
    description: 'Catatan tindakan penting. Tidak bisa diubah atau dihapus.',
  },
  defaultSort: '-createdAt',
  access: {
    read: kelolaAdminPlus,
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  indexes: [{ fields: ['entityType', 'entityId', 'createdAt'] }],
  fields: [
    { name: 'actor', label: 'Oleh', type: 'relationship', relationTo: 'users' },
    { name: 'action', label: 'Tindakan', type: 'text', required: true },
    { name: 'entityType', label: 'Jenis entitas', type: 'text', required: true },
    { name: 'entityId', label: 'ID entitas', type: 'text', required: true },
    { name: 'meta', type: 'json' },
  ],
}
