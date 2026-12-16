import { hookAuditPengaturan } from '@/lib/audit'
import type { GlobalConfig } from 'payload'

import { isAdminPlus, type PenggunaAkses } from '@/access/peran'
import { hookRevalidasiGlobal } from '@/lib/revalidasi'

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  hooks: { afterChange: [hookRevalidasiGlobal, hookAuditPengaturan] },
  label: 'Pengaturan Situs',
  access: {
    read: () => true,
    update: ({ req: { user } }) => isAdminPlus(user as PenggunaAkses | null),
  },
  fields: [
    // Nama merek tidak di-hardcode (keputusan K1).
    {
      name: 'siteName',
      label: 'Nama situs',
      type: 'text',
      required: true,
      defaultValue: 'BiinzzHot',
    },
    { name: 'tagline', type: 'text', maxLength: 160 },
    {
      name: 'hero',
      label: 'Hero beranda',
      type: 'group',
      admin: { description: 'Kosongkan untuk memakai judul bawaan.' },
      fields: [
        { name: 'judul', label: 'Judul', type: 'text', maxLength: 120 },
        { name: 'subjudul', label: 'Subjudul', type: 'textarea', maxLength: 240 },
      ],
    },
    { name: 'logo', type: 'upload', relationTo: 'media' },
    {
      name: 'kontak',
      type: 'group',
      fields: [
        { name: 'email', type: 'email' },
        { name: 'telepon', type: 'text' },
        {
          name: 'whatsapp',
          type: 'text',
          admin: { description: 'Format internasional, mis. 6281234567890' },
        },
        { name: 'alamat', type: 'textarea' },
      ],
    },
    {
      name: 'sosial',
      label: 'Media sosial',
      type: 'array',
      fields: [
        {
          name: 'platform',
          type: 'select',
          required: true,
          options: ['instagram', 'tiktok', 'youtube', 'x', 'facebook', 'linkedin', 'discord'].map(
            (p) => ({
              label: p,
              value: p,
            }),
          ),
        },
        {
          name: 'url',
          type: 'text',
          required: true,
          validate: (v: string | null | undefined) =>
            !v || /^https:\/\//.test(v) ? true : 'URL harus diawali https://',
        },
      ],
    },
    {
      name: 'defaultSeo',
      label: 'SEO bawaan',
      type: 'group',
      fields: [
        { name: 'title', type: 'text', maxLength: 70 },
        { name: 'description', type: 'textarea', maxLength: 160 },
        { name: 'ogImage', type: 'upload', relationTo: 'media' },
      ],
    },
    {
      name: 'adsEnabled',
      label: 'Iklan aktif (kill switch)',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        description:
          'Matikan untuk menyembunyikan semua iklan di seluruh situs dalam hitungan detik. Kampanye, jadwal, dan laporan tidak berubah.',
      },
    },
    { name: 'analyticsEnabled', label: 'Analitik aktif', type: 'checkbox', defaultValue: false },
  ],
}
