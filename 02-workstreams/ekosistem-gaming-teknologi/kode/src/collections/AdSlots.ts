import type { CollectionConfig } from 'payload'

import { kelolaIklan } from '@/access/iklan'
import { hookRevalidasiHapus, hookRevalidasiUbah } from '@/lib/revalidasi'
import { FORMAT_IKLAN, KUNCI_SLOT, LABEL_FORMAT } from '@/domain/iklan/konstanta'

const ukuran = (v: unknown) =>
  Number.isInteger(v) && Number(v) > 0 && Number(v) <= 2000
    ? true
    : 'Isi bilangan bulat 1–2000 (piksel).'

/**
 * Slot tayang. Dibuat oleh migrasi (kuncinya dipakai di kode halaman), jadi tidak bisa dibuat atau
 * dihapus dari admin; pengelola iklan hanya bisa menyalakan/mematikan dan mengubah ukuran.
 */
export const AdSlots: CollectionConfig = {
  slug: 'ad-slots',
  labels: { singular: 'Slot iklan', plural: 'Slot iklan' },
  admin: {
    group: 'Iklan',
    useAsTitle: 'key',
    defaultColumns: ['key', 'placement', 'format', 'enabled'],
  },
  access: { read: kelolaIklan, create: () => false, update: kelolaIklan, delete: () => false },
  // Slot iklan publik membaca koleksi ini lewat cache bertag `konten`.
  hooks: { afterChange: [hookRevalidasiUbah], afterDelete: [hookRevalidasiHapus] },
  fields: [
    {
      name: 'key',
      label: 'Kunci',
      type: 'select',
      required: true,
      unique: true,
      options: KUNCI_SLOT.map((k) => ({ label: k, value: k })),
      access: { update: () => false },
      admin: { readOnly: true },
    },
    { name: 'placement', label: 'Lokasi', type: 'text', required: true, maxLength: 120 },
    {
      name: 'format',
      type: 'select',
      required: true,
      options: FORMAT_IKLAN.map((f) => ({ label: LABEL_FORMAT[f], value: f })),
      access: { update: () => false },
      admin: { readOnly: true },
    },
    {
      type: 'row',
      fields: [
        { name: 'width', label: 'Lebar (px)', type: 'number', required: true, validate: ukuran },
        { name: 'height', label: 'Tinggi (px)', type: 'number', required: true, validate: ukuran },
      ],
    },
    {
      name: 'enabled',
      label: 'Slot aktif',
      type: 'checkbox',
      defaultValue: true,
      admin: { position: 'sidebar' },
    },
  ],
}
