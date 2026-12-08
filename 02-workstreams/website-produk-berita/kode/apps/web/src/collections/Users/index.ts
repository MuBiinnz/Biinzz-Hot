import type { Access, CollectionConfig, FieldAccess, Where } from 'payload'
import { adminAtauPemilik, isAdmin, isKontributorAktif, sembunyikanDariKontributor } from '@/access'
import { fieldSlug } from '@/lib/slug'
import type { User } from '@/payload-types'
import {
  beritahuAdminPendaftar,
  catatPersetujuan,
  dekripsiNomor,
  enkripsiNomor,
  paksaPendaftaranAman,
  tolakLoginBelumDisetujui,
  turunkanKontenAkunBeku,
} from './hooks'

const hanyaAdmin: FieldAccess = ({ req: { user } }) => isAdmin(user as User | null)

const pemilikAtauAdmin: FieldAccess = ({ req: { user }, id }) =>
  isAdmin(user as User | null) || (Boolean(user) && user?.id === id)

// Profil publik hanya untuk akun disetujui; akun lain terlihat oleh pemilik dan admin.
const bacaProfil: Access = ({ req: { user } }): boolean | Where => {
  if (isAdmin(user as User | null)) return true
  if (user) return { or: [{ status: { equals: 'disetujui' } }, { id: { equals: user.id } }] }
  return { status: { equals: 'disetujui' } }
}

export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    useAsTitle: 'nama',
    hidden: sembunyikanDariKontributor,
  },
  auth: process.env.NODE_ENV === 'production' ? { cookies: { secure: true } } : true,
  access: {
    create: ({ req: { user } }) => isAdmin(user as User | null),
    read: bacaProfil,
    update: adminAtauPemilik('id'),
    delete: ({ req: { user } }) => isAdmin(user as User | null),
    admin: ({ req: { user } }) => isAdmin(user as User | null) || isKontributorAktif(user as User | null),
  },
  hooks: {
    beforeLogin: [tolakLoginBelumDisetujui],
    beforeChange: [paksaPendaftaranAman, catatPersetujuan],
    afterChange: [turunkanKontenAkunBeku, beritahuAdminPendaftar],
  },
  fields: [
    { name: 'email', type: 'email', required: true, unique: true, access: { read: pemilikAtauAdmin } },
    { name: 'nama', type: 'text', required: true },
    fieldSlug('nama'),
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'penulis',
      options: [
        { label: 'Admin', value: 'admin' },
        { label: 'Penulis', value: 'penulis' },
        { label: 'Developer', value: 'developer' },
      ],
      access: { update: hanyaAdmin },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'menunggu',
      options: [
        { label: 'Menunggu', value: 'menunggu' },
        { label: 'Disetujui', value: 'disetujui' },
        { label: 'Ditolak', value: 'ditolak' },
        { label: 'Dibekukan', value: 'dibekukan' },
      ],
      access: { update: hanyaAdmin },
    },
    { name: 'disetujuiPada', type: 'date', access: { create: hanyaAdmin, update: hanyaAdmin } },
    { name: 'alasanDaftar', type: 'textarea', access: { read: pemilikAtauAdmin } },
    { name: 'bio', type: 'textarea' },
    { name: 'foto', type: 'upload', relationTo: 'media' },
    { name: 'namaStudio', type: 'text', admin: { condition: (data) => data?.role === 'developer' } },
    {
      name: 'rekening',
      type: 'group',
      access: { read: pemilikAtauAdmin },
      fields: [
        { name: 'bank', type: 'text' },
        {
          name: 'nomor',
          type: 'text',
          hooks: { beforeChange: [enkripsiNomor], afterRead: [dekripsiNomor] },
        },
        { name: 'atasNama', type: 'text' },
      ],
    },
  ],
}
