import type { CollectionConfig } from 'payload'
import { hanyaAdmin, hanyaAdminField, sembunyikanDariKontributor } from '@/access'

export const Brief: CollectionConfig = {
  slug: 'brief',
  labels: { singular: 'Brief', plural: 'Brief' },
  admin: { useAsTitle: 'nama', hidden: sembunyikanDariKontributor },
  access: { read: hanyaAdmin, create: () => true, update: hanyaAdmin, delete: hanyaAdmin },
  fields: [
    { name: 'nama', type: 'text', required: true },
    { name: 'kontakWa', type: 'text', required: true },
    { name: 'namaUsaha', type: 'text' },
    { name: 'paket', type: 'relationship', relationTo: 'paket' },
    {
      name: 'jenisWebsite',
      type: 'select',
      required: true,
      options: [
        { label: 'Company profile', value: 'company-profile' },
        { label: 'Toko online', value: 'toko-online' },
        { label: 'Landing page', value: 'landing-page' },
        { label: 'Aplikasi web', value: 'aplikasi-web' },
        { label: 'Lainnya', value: 'lainnya' },
      ],
    },
    { name: 'keinginanDesain', type: 'textarea', maxLength: 2000 },
    {
      name: 'anggaranKisaran',
      type: 'select',
      options: [
        { label: 'Kurang dari 2 juta', value: '<2jt' },
        { label: '2 - 5 juta', value: '2-5jt' },
        { label: '5 - 10 juta', value: '5-10jt' },
        { label: 'Lebih dari 10 juta', value: '>10jt' },
        { label: 'Belum tahu', value: 'belum-tahu' },
      ],
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'baru',
      // Create publik: hanya admin yang boleh menentukan status; selain itu default 'baru' berlaku.
      access: { create: hanyaAdminField },
      options: [
        { label: 'Baru', value: 'baru' },
        { label: 'Dihubungi', value: 'dihubungi' },
        { label: 'Selesai', value: 'selesai' },
      ],
    },
  ],
}
