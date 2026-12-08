import type { Access, CollectionConfig, Where } from 'payload'
import { filterDaftarMilik, isAdmin, isKontributorAktif, tampilkanUntukPeran } from '@/access'
import { fieldSlug } from '@/lib/slug'
import type { User } from '@/payload-types'
import { aturStatusTerbit } from './hooks'

const penulisAktif = (user: User | null) => user?.role === 'penulis' && isKontributorAktif(user)

const bacaArtikel: Access = ({ req: { user } }): boolean | Where => {
  if (isAdmin(user as User | null)) return true
  if (user) return { or: [{ status: { equals: 'terbit' } }, { penulis: { equals: user.id } }] }
  return { status: { equals: 'terbit' } }
}

export const Artikel: CollectionConfig = {
  slug: 'artikel',
  labels: { singular: 'Artikel', plural: 'Artikel' },
  admin: { useAsTitle: 'judul', hidden: tampilkanUntukPeran('penulis'), baseFilter: filterDaftarMilik('penulis') },
  access: {
    read: bacaArtikel,
    create: ({ req: { user } }) => isAdmin(user as User | null) || penulisAktif(user as User | null),
    update: ({ req: { user } }): boolean | Where => {
      if (isAdmin(user as User | null)) return true
      if (penulisAktif(user as User | null)) return { penulis: { equals: user!.id } }
      return false
    },
    delete: ({ req: { user } }) => isAdmin(user as User | null),
  },
  hooks: { beforeChange: [aturStatusTerbit] },
  fields: [
    { name: 'judul', type: 'text', required: true },
    fieldSlug('judul'),
    { name: 'sampul', type: 'upload', relationTo: 'media', required: true },
    { name: 'ringkasan', type: 'textarea' },
    { name: 'konten', type: 'richText' },
    { name: 'produkTerkait', type: 'relationship', relationTo: 'produk' },
    { name: 'paketTerkait', type: 'relationship', relationTo: 'paket' },
    { name: 'kategori', type: 'relationship', relationTo: 'kategori' },
    { name: 'penulis', type: 'relationship', relationTo: 'users', required: true, admin: { position: 'sidebar' } },
    {
      name: 'jenis',
      type: 'select',
      required: true,
      defaultValue: 'biasa',
      options: [
        { label: 'Biasa', value: 'biasa' },
        { label: 'Bersponsor', value: 'bersponsor' },
        { label: 'Promo jasa web', value: 'promo-jasa-web' },
        { label: 'Kurasi', value: 'kurasi' },
      ],
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'draf',
      options: [
        { label: 'Draf', value: 'draf' },
        { label: 'Terbit', value: 'terbit' },
        { label: 'Menunggu persetujuan', value: 'menunggu-persetujuan' },
        { label: 'Diturunkan', value: 'diturunkan' },
      ],
    },
    { name: 'tanggalTerbit', type: 'date', admin: { position: 'sidebar', date: { pickerAppearance: 'dayAndTime' } } },
    { name: 'sumberUrl', type: 'text', admin: { condition: (data) => data?.jenis === 'kurasi' } },
  ],
}
