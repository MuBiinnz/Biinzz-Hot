import type { CollectionConfig } from 'payload'

import { kelolaIklan } from '@/access/iklan'
import { hookCreativeSebelumHapus } from '@/lib/iklan/hook-iklan'
import { hookRevalidasiHapus, hookRevalidasiUbah } from '@/lib/revalidasi'
import { FORMAT_IKLAN, LABEL_FORMAT, STATUS_PERSETUJUAN } from '@/domain/iklan/konstanta'
import { hookAuditHapus } from '@/lib/audit'

const urlHttps = (v: unknown) => {
  if (typeof v !== 'string' || !v) return 'URL tujuan wajib diisi.'
  try {
    return new URL(v).protocol === 'https:' ? true : 'URL tujuan harus diawali https://'
  } catch {
    return 'URL tujuan tidak valid.'
  }
}

export const AdCreatives: CollectionConfig = {
  slug: 'ad-creatives',
  labels: { singular: 'Creative iklan', plural: 'Creative iklan' },
  admin: {
    group: 'Iklan',
    useAsTitle: 'name',
    defaultColumns: ['name', 'campaign', 'format', 'approvalStatus', 'weight'],
  },
  access: { read: kelolaIklan, create: kelolaIklan, update: kelolaIklan, delete: kelolaIklan },
  // Slot iklan publik membaca koleksi ini lewat cache bertag `konten`.
  hooks: {
    afterChange: [hookRevalidasiUbah],
    beforeDelete: [hookCreativeSebelumHapus],
    afterDelete: [hookAuditHapus, hookRevalidasiHapus],
  },
  fields: [
    {
      name: 'campaign',
      label: 'Kampanye',
      type: 'relationship',
      relationTo: 'campaigns',
      required: true,
      index: true,
    },
    { name: 'name', label: 'Nama', type: 'text', required: true, maxLength: 120 },
    {
      name: 'format',
      type: 'select',
      required: true,
      options: FORMAT_IKLAN.map((f) => ({ label: LABEL_FORMAT[f], value: f })),
      admin: { description: 'Harus sama dengan format slot tempat iklan tayang.' },
    },
    { name: 'media', label: 'Gambar', type: 'upload', relationTo: 'media', required: true },
    {
      name: 'destinationUrl',
      label: 'URL tujuan',
      type: 'text',
      required: true,
      maxLength: 2000,
      validate: urlHttps,
    },
    {
      name: 'altText',
      label: 'Teks alternatif',
      type: 'text',
      required: true,
      maxLength: 200,
      admin: { description: 'Deskripsi gambar untuk pembaca layar.' },
    },
    {
      name: 'sponsorLabel',
      label: 'Label sponsor',
      type: 'text',
      required: true,
      defaultValue: 'Iklan',
      maxLength: 30,
    },
    {
      name: 'approvalStatus',
      label: 'Persetujuan',
      type: 'select',
      required: true,
      defaultValue: 'menunggu',
      options: STATUS_PERSETUJUAN.map((s) => ({ label: s, value: s })),
      admin: { position: 'sidebar' },
    },
    {
      name: 'weight',
      label: 'Bobot (1–10)',
      type: 'number',
      required: true,
      defaultValue: 1,
      min: 1,
      max: 10,
      validate: (v: unknown) =>
        Number.isInteger(v) && Number(v) >= 1 && Number(v) <= 10
          ? true
          : 'Bobot harus bilangan bulat 1–10.',
      admin: { position: 'sidebar', description: 'Makin besar, makin sering tampil.' },
    },
  ],
}
