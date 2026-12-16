import type { CollectionConfig } from 'payload'

import { kelolaIklan } from '@/access/iklan'
import { hookPengiklanSebelumHapus } from '@/lib/iklan/hook-iklan'
import { hookAuditHapus } from '@/lib/audit'

export const Advertisers: CollectionConfig = {
  slug: 'advertisers',
  labels: { singular: 'Pengiklan', plural: 'Pengiklan' },
  admin: {
    group: 'Iklan',
    useAsTitle: 'companyName',
    defaultColumns: ['companyName', 'contactName', 'status', 'updatedAt'],
  },
  access: { read: kelolaIklan, create: kelolaIklan, update: kelolaIklan, delete: kelolaIklan },
  hooks: {
    afterDelete: [hookAuditHapus],
    beforeDelete: [hookPengiklanSebelumHapus],
  },
  fields: [
    { name: 'companyName', label: 'Nama perusahaan', type: 'text', required: true, maxLength: 120 },
    { name: 'contactName', label: 'Nama kontak', type: 'text', required: true, maxLength: 120 },
    { name: 'email', type: 'email', required: true },
    { name: 'phone', label: 'Telepon', type: 'text', maxLength: 30 },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'aktif',
      options: [
        { label: 'Aktif', value: 'aktif' },
        { label: 'Nonaktif', value: 'nonaktif' },
      ],
      admin: { position: 'sidebar' },
    },
    { name: 'notes', label: 'Catatan internal', type: 'textarea', maxLength: 2000 },
  ],
}
