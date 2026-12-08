import type { CollectionConfig } from 'payload'
import { hanyaAdmin, sembunyikanDariKontributor } from '@/access'

export const Paket: CollectionConfig = {
  slug: 'paket',
  labels: { singular: 'Paket', plural: 'Paket' },
  admin: { useAsTitle: 'nama', hidden: sembunyikanDariKontributor },
  access: { read: () => true, create: hanyaAdmin, update: hanyaAdmin, delete: hanyaAdmin },
  fields: [
    { name: 'nama', type: 'text', required: true },
    {
      name: 'hargaMulai',
      type: 'number',
      required: true,
      min: 0,
      admin: { description: 'Rupiah, bilangan bulat.' },
      validate: (v: number | null | undefined) =>
        typeof v === 'number' && Number.isInteger(v) && v >= 0
          ? true
          : 'Harga harus bilangan bulat ≥ 0.',
    },
    { name: 'fitur', type: 'array', fields: [{ name: 'teks', type: 'text', required: true }] },
    { name: 'contohHasil', type: 'relationship', relationTo: 'produk', hasMany: true },
    { name: 'urutan', type: 'number', defaultValue: 0 },
  ],
}
