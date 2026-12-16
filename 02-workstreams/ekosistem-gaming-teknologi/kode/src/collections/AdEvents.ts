import type { CollectionConfig } from 'payload'

import { kelolaIklan } from '@/access/iklan'

/**
 * Event impresi/klik iklan (TDD §6.4). Hanya sistem yang menulis (`INSERT … ON CONFLICT DO NOTHING`
 * di `src/lib/iklan/event.ts`); tidak ada data pribadi: tanpa IP, tanpa user-agent, tanpa cookie.
 */
export const AdEvents: CollectionConfig = {
  slug: 'ad-events',
  labels: { singular: 'Event iklan', plural: 'Event iklan' },
  admin: {
    group: 'Iklan',
    useAsTitle: 'type',
    defaultColumns: ['type', 'campaign', 'creative', 'slot', 'occurredAt'],
    description: 'Impresi dan klik yang lolos filter. Tidak bisa diubah atau dihapus.',
  },
  defaultSort: '-occurredAt',
  access: { read: kelolaIklan, create: () => false, update: () => false, delete: () => false },
  indexes: [{ fields: ['campaign', 'type', 'occurredAt'] }],
  fields: [
    { name: 'creative', type: 'relationship', relationTo: 'ad-creatives', required: true },
    { name: 'campaign', type: 'relationship', relationTo: 'campaigns', required: true },
    { name: 'slot', type: 'relationship', relationTo: 'ad-slots', required: true },
    {
      name: 'type',
      label: 'Jenis',
      type: 'select',
      required: true,
      options: [
        { label: 'Impresi', value: 'impression' },
        { label: 'Klik', value: 'click' },
      ],
    },
    { name: 'occurredAt', label: 'Waktu', type: 'date', required: true },
    { name: 'dedupeKey', type: 'text', required: true, unique: true },
  ],
}
