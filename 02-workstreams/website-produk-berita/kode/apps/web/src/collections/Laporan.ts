import type { CollectionConfig } from 'payload'
import { hanyaAdmin, hanyaAdminField, sembunyikanDariKontributor } from '@/access'

export const Laporan: CollectionConfig = {
  slug: 'laporan',
  labels: { singular: 'Laporan', plural: 'Laporan' },
  admin: { useAsTitle: 'idTarget', hidden: sembunyikanDariKontributor },
  access: { read: hanyaAdmin, create: () => true, update: hanyaAdmin, delete: hanyaAdmin },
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
    { name: 'idTarget', type: 'text', required: true },
    { name: 'alasan', type: 'textarea', required: true, maxLength: 1000 },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'baru',
      // Create publik: hanya admin yang boleh menentukan status; selain itu default 'baru' berlaku.
      access: { create: hanyaAdminField },
      options: [
        { label: 'Baru', value: 'baru' },
        { label: 'Ditangani', value: 'ditangani' },
      ],
    },
  ],
}
