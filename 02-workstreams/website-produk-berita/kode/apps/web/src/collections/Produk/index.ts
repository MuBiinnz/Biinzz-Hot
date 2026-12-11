import type { Access, CollectionConfig, Where } from 'payload'
import { filterDaftarMilik, isAdmin, isKontributorAktif, tampilkanUntukPeran } from '@/access'
import { fieldSlug } from '@/lib/slug'
import { adalahUrlDemo, adalahUrlHttps, adalahUrlYoutube } from '@/lib/validasi'
import type { User } from '@/payload-types'
import { aturProduk } from './hooks'

const developerAktif = (user: User | null) => user?.role === 'developer' && isKontributorAktif(user)

const hanyaAdmin = ({ req: { user } }: { req: { user: unknown } }) => isAdmin(user as User | null)

const bacaProduk: Access = ({ req: { user } }): boolean | Where => {
  if (isAdmin(user as User | null)) return true
  if (user) return { or: [{ status: { equals: 'terbit' } }, { pemilik: { equals: user.id } }] }
  return { status: { equals: 'terbit' } }
}

export const Produk: CollectionConfig = {
  slug: 'produk',
  labels: { singular: 'Produk', plural: 'Produk' },
  admin: { useAsTitle: 'nama', hidden: tampilkanUntukPeran('developer'), baseFilter: filterDaftarMilik('pemilik') },
  access: {
    read: bacaProduk,
    create: ({ req: { user } }) => isAdmin(user as User | null) || developerAktif(user as User | null),
    update: ({ req: { user } }): boolean | Where => {
      if (isAdmin(user as User | null)) return true
      if (developerAktif(user as User | null)) return { pemilik: { equals: user!.id } }
      return false
    },
    delete: hanyaAdmin,
  },
  hooks: { beforeChange: [aturProduk] },
  fields: [
    { name: 'nama', type: 'text', required: true },
    fieldSlug('nama'),
    { name: 'jenis', type: 'relationship', relationTo: 'jenis-produk', required: true },
    { name: 'sampul', type: 'upload', relationTo: 'media', required: true },
    { name: 'deskripsi', type: 'richText' },
    {
      name: 'spesifikasi',
      type: 'array',
      fields: [
        { name: 'label', type: 'text', required: true },
        { name: 'nilai', type: 'text', required: true },
      ],
    },
    {
      name: 'galeri',
      type: 'array',
      fields: [{ name: 'gambar', type: 'upload', relationTo: 'media', required: true }],
    },
    {
      name: 'trailerUrl',
      type: 'text',
      validate: (nilai: string | null | undefined) =>
        !nilai || adalahUrlYoutube(nilai) || 'Trailer harus berupa URL YouTube',
    },
    {
      name: 'tautanToko',
      type: 'array',
      fields: [
        {
          name: 'platform',
          type: 'select',
          required: true,
          options: [
            { label: 'Play Store', value: 'play-store' },
            { label: 'App Store', value: 'app-store' },
            { label: 'Steam', value: 'steam' },
            { label: 'itch.io', value: 'itch-io' },
            { label: 'Lainnya', value: 'lainnya' },
          ],
        },
        {
          name: 'url',
          type: 'text',
          required: true,
          validate: (nilai: string | null | undefined) =>
            (!!nilai && adalahUrlHttps(nilai)) || 'URL tautan harus diawali https://',
        },
      ],
    },
    {
      name: 'demoUrl',
      type: 'text',
      access: { create: hanyaAdmin, update: hanyaAdmin },
      admin: { description: 'Hanya admin. Harus berada di DEMO_ORIGIN.' },
      validate: (nilai: string | null | undefined) => {
        if (!nilai) return true
        const asal = process.env.DEMO_ORIGIN
        if (!asal) return 'DEMO_ORIGIN belum diatur, demo tidak dapat diisi'
        if (adalahUrlDemo(nilai, asal)) return true
        return `Demo harus berada di ${asal}`
      },
    },
    {
      name: 'model3d',
      type: 'upload',
      relationTo: 'model-3d',
      access: { create: hanyaAdmin, update: hanyaAdmin },
      admin: { description: 'Hanya admin. GLB Draco/KTX2.' },
    },
    { name: 'pemilik', type: 'relationship', relationTo: 'users', required: true, admin: { position: 'sidebar' } },
    {
      name: 'unggulan',
      type: 'checkbox',
      defaultValue: false,
      access: { create: hanyaAdmin, update: hanyaAdmin },
      admin: { position: 'sidebar', description: 'Tampil di beranda.' },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'draf',
      options: [
        { label: 'Draf', value: 'draf' },
        { label: 'Terbit', value: 'terbit' },
        { label: 'Diturunkan', value: 'diturunkan' },
      ],
    },
  ],
}
