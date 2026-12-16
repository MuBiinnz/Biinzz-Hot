import type { CollectionConfig } from 'payload'

import { kelolaAdminPlus } from '@/access/perusahaan'
import { ANGGARAN, STATUS_LEAD, SUMBER_LEAD } from '@/domain/lead/skema'
import { hookAuditHapus } from '@/lib/audit'

/**
 * Lead dari form kontak & pasang iklan. Dibuat HANYA lewat Server Action (overrideAccess),
 * jadi create ditutup untuk semua peran, termasuk lewat REST API. Retensi 24 bulan (TDD §4.1).
 */
export const ContactLeads: CollectionConfig = {
  slug: 'contact-leads',
  labels: { singular: 'Lead', plural: 'Lead' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'email', 'source', 'status', 'createdAt'],
    description: 'Permintaan dari form Kontak dan Pasang Iklan.',
  },
  defaultSort: '-createdAt',
  hooks: { afterDelete: [hookAuditHapus] },
  access: {
    create: () => false,
    read: kelolaAdminPlus,
    update: kelolaAdminPlus,
    delete: kelolaAdminPlus,
  },
  indexes: [{ fields: ['ipHash', 'createdAt'] }],
  fields: [
    { name: 'name', label: 'Nama', type: 'text', required: true },
    { name: 'email', type: 'email', required: true },
    { name: 'phone', label: 'Telepon', type: 'text' },
    { name: 'company', label: 'Perusahaan', type: 'text' },
    {
      name: 'serviceInterest',
      label: 'Layanan diminati',
      type: 'relationship',
      relationTo: 'services',
    },
    {
      name: 'budgetRange',
      label: 'Perkiraan anggaran',
      type: 'select',
      options: Object.entries(ANGGARAN).map(([value, label]) => ({ value, label })),
    },
    { name: 'message', label: 'Pesan', type: 'textarea', required: true },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'baru',
      options: STATUS_LEAD.map((s) => ({ label: s, value: s })),
      admin: { position: 'sidebar' },
    },
    {
      name: 'source',
      label: 'Sumber',
      type: 'select',
      required: true,
      options: SUMBER_LEAD.map((s) => ({ label: s, value: s })),
      admin: { position: 'sidebar', readOnly: true },
    },
    {
      name: 'consentAt',
      label: 'Persetujuan diberikan',
      type: 'date',
      required: true,
      admin: { position: 'sidebar', readOnly: true },
    },
    { name: 'notes', label: 'Catatan internal', type: 'textarea' },
    {
      // Hash IP bergaram untuk rate limit; bukan IP mentah. Tidak ditampilkan di admin.
      name: 'ipHash',
      type: 'text',
      index: true,
      admin: { hidden: true },
      access: { read: () => false },
    },
  ],
}
