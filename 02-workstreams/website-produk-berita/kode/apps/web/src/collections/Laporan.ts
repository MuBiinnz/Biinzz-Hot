import type { CollectionConfig } from 'payload'
import { hanyaAdmin, sembunyikanDariKontributor } from '@/access'

export const Laporan: CollectionConfig = {
  slug: 'laporan',
  labels: { singular: 'Laporan', plural: 'Laporan' },
  admin: { useAsTitle: 'idTarget', hidden: sembunyikanDariKontributor },
  access: { read: hanyaAdmin, create: hanyaAdmin, update: hanyaAdmin, delete: hanyaAdmin },
  fields: [
    {
      name: 'jenisTarget',
      type: 'select',
      required: true,
      options: [
        { label: 'Artikel', value: 'artikel' },
        { label: 'Produk', value: 'produk' },
      ],
    },
    { name: 'idTarget', type: 'text', required: true, maxLength: 40 },
    { name: 'alasan', type: 'textarea', required: true, maxLength: 1000 },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'baru',
      options: [
        { label: 'Baru', value: 'baru' },
        { label: 'Ditangani', value: 'ditangani' },
      ],
    },
  ],
}
