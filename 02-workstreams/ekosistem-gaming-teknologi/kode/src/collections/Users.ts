import { APIError, type Access, type CollectionConfig, type FieldAccess, type Where } from 'payload'

import {
  PERAN,
  STATUS_PENGGUNA,
  isAdminPlus,
  isAktif,
  isEditorPlus,
  isSuperAdmin,
  type PenggunaAkses,
} from '@/access/peran'
import { periksaPerubahanPengguna } from '@/domain/pengguna/aturan'
import { hookSlugUnik } from '@/lib/slug-unik'
import { endpointUndangan } from '@/lib/pengguna/endpoint-undangan'
import { hookAuditLoginGagal, hookBatasLoginPerIp } from '@/lib/pengguna/keamanan-login'
import {
  hookPenggunaSebelumHapus,
  hookPenggunaSetelahHapus,
  hookPenggunaSetelahUbah,
} from '@/lib/pengguna/hook-pengguna'
import { hookRevalidasiHapus, hookRevalidasiPenulis } from '@/lib/revalidasi'

const pengguna = (u: unknown) => u as PenggunaAkses | null

const hanyaAdminField: FieldAccess = ({ req: { user } }) => isAdminPlus(pengguna(user))

const diriSendiri = (u: PenggunaAkses): Where => ({ id: { equals: u.id } })

const bacaUsers: Access = ({ req: { user } }) => {
  const u = pengguna(user)
  if (!isAktif(u)) return false
  return isEditorPlus(u) ? true : diriSendiri(u)
}

const ubahUsers: Access = ({ req: { user } }) => {
  const u = pengguna(user)
  if (!isAktif(u)) return false
  if (isSuperAdmin(u)) return true
  if (isAdminPlus(u)) {
    const bukanSuperAdmin: Where = { role: { not_equals: 'super-admin' } }
    return { or: [bukanSuperAdmin, diriSendiri(u)] }
  }
  return diriSendiri(u)
}

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'Pengguna', plural: 'Pengguna' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'email', 'role', 'status'],
  },
  auth: {
    tokenExpiration: 60 * 60 * 8, // 8 jam
    maxLoginAttempts: 5,
    lockTime: 10 * 60 * 1000, // 10 menit
    cookies: {
      sameSite: 'Lax',
      secure: process.env.NODE_ENV === 'production',
    },
  },
  access: {
    // Panel admin hanya untuk akun aktif.
    admin: ({ req: { user } }) => isAktif(pengguna(user)),
    // Tidak ada pendaftaran publik (keputusan K3): akun dibuat admin.
    create: ({ req: { user } }) => isAdminPlus(pengguna(user)),
    read: bacaUsers,
    update: ubahUsers,
    delete: ({ req: { user } }) => {
      const u = pengguna(user)
      if (!isAktif(u) || !isSuperAdmin(u)) return false
      return { id: { not_equals: u.id } }
    },
  },
  endpoints: [endpointUndangan],
  hooks: {
    beforeOperation: [hookBatasLoginPerIp],
    afterError: [hookAuditLoginGagal],
    afterChange: [hookRevalidasiPenulis, hookPenggunaSetelahUbah],
    beforeDelete: [hookPenggunaSebelumHapus],
    afterDelete: [hookRevalidasiHapus, hookPenggunaSetelahHapus],
    beforeLogin: [
      ({ user }) => {
        if (pengguna(user)?.status === 'nonaktif') {
          throw new APIError('Akun ini nonaktif. Hubungi administrator.', 403)
        }
        return user
      },
    ],
    beforeValidate: [hookSlugUnik('users', 'slugPenulis', 'name')],
    beforeChange: [
      async ({ data, operation, originalDoc, req }) => {
        // Pengguna pertama (dibuat lewat halaman create-first-user) menjadi super-admin.
        if (operation === 'create' && !req.user) {
          const { totalDocs } = await req.payload.count({ collection: 'users', req })
          if (totalDocs === 0) {
            data.role = 'super-admin'
            data.status = 'aktif'
          }
        }

        if (operation === 'create' || operation === 'update') {
          const pesan = periksaPerubahanPengguna({
            actor: pengguna(req.user),
            operation,
            original: originalDoc,
            data,
          })
          if (pesan) throw new APIError(pesan, 403)
        }
        return data
      },
    ],
  },
  fields: [
    {
      name: 'panelUndangan',
      type: 'ui',
      admin: {
        position: 'sidebar',
        components: { Field: '/components/admin/PanelUndangan#PanelUndangan' },
      },
    },
    { name: 'name', label: 'Nama', type: 'text', required: true },
    {
      name: 'role',
      label: 'Peran',
      type: 'select',
      required: true,
      defaultValue: 'contributor',
      saveToJWT: true,
      options: PERAN.map((p) => ({ label: p, value: p })),
      access: { create: hanyaAdminField, update: hanyaAdminField },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'aktif',
      saveToJWT: true,
      options: STATUS_PENGGUNA.map((s) => ({ label: s, value: s })),
      access: { create: hanyaAdminField, update: hanyaAdminField },
    },
    {
      name: 'canManageAds',
      label: 'Boleh mengelola iklan',
      type: 'checkbox',
      defaultValue: false,
      access: { create: hanyaAdminField, update: hanyaAdminField },
    },
    {
      name: 'slugPenulis',
      label: 'Slug profil penulis',
      type: 'text',
      unique: true,
      index: true,
      admin: { description: 'Otomatis dari nama bila dikosongkan.' },
    },
    { name: 'bio', type: 'textarea', maxLength: 500 },
    { name: 'avatar', type: 'upload', relationTo: 'media' },
  ],
}
