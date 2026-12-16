import type { CollectionConfig, FieldAccess } from 'payload'

import { kelolaIklan } from '@/access/iklan'
import { hookRevalidasiHapus, hookRevalidasiUbah } from '@/lib/revalidasi'
import {
  LABEL_STATUS_KAMPANYE,
  METODE_PEMBAYARAN,
  STATUS_KAMPANYE,
  STATUS_PEMBAYARAN,
  cekPeriode,
} from '@/domain/iklan/konstanta'
import { hookKampanyeAuditBayar, hookKampanyeSebelumHapus } from '@/lib/iklan/hook-iklan'
import { endpointLaporanKampanye } from '@/lib/iklan/laporan'
import { endpointTransisiKampanye } from '@/lib/iklan/transisi-kampanye'
import { hookAuditHapus } from '@/lib/audit'

/** Field yang hanya berubah lewat endpoint transisi kampanye (TDD §5.3). */
const FIELD_TRANSISI = ['status', 'statusReason'] as const

const nilai = (v: unknown) => (v == null ? null : String(v))

const hanyaLewatTransisi = (
  field: (typeof FIELD_TRANSISI)[number],
): { create: FieldAccess; update: FieldAccess } => ({
  create: () => false,
  update: ({ siblingData, doc }) => nilai(siblingData?.[field]) === nilai(doc?.[field]),
})

const rupiah = (min: number) => (v: unknown) =>
  v == null || (Number.isInteger(v) && Number(v) >= min)
    ? true
    : `Isi bilangan bulat rupiah${min > 0 ? ' lebih dari 0' : ''}, tanpa titik atau koma.`

export const Campaigns: CollectionConfig = {
  slug: 'campaigns',
  labels: { singular: 'Kampanye', plural: 'Kampanye' },
  admin: {
    group: 'Iklan',
    useAsTitle: 'name',
    defaultColumns: ['name', 'advertiser', 'status', 'startAt', 'endAt'],
  },
  defaultSort: '-startAt',
  indexes: [{ fields: ['status', 'startAt', 'endAt'] }],
  endpoints: [endpointTransisiKampanye, endpointLaporanKampanye],
  access: { read: kelolaIklan, create: kelolaIklan, update: kelolaIklan, delete: kelolaIklan },
  hooks: {
    beforeChange: [
      ({ data, operation, originalDoc, req }) => {
        // Pulihkan versi / update biasa tidak bisa mengubah status (hanya transisi).
        if (operation === 'update' && req.user && !req.context?.transisi && originalDoc) {
          for (const f of FIELD_TRANSISI) data[f] = originalDoc[f]
        }
        return data
      },
    ],
    afterChange: [hookKampanyeAuditBayar, hookRevalidasiUbah],
    afterDelete: [hookAuditHapus, hookRevalidasiHapus],
    beforeDelete: [hookKampanyeSebelumHapus],
  },
  fields: [
    {
      name: 'panelKampanye',
      type: 'ui',
      admin: {
        position: 'sidebar',
        components: { Field: '/components/admin/PanelKampanye#PanelKampanye' },
      },
    },
    {
      name: 'advertiser',
      label: 'Pengiklan',
      type: 'relationship',
      relationTo: 'advertisers',
      required: true,
      index: true,
    },
    { name: 'name', label: 'Nama kampanye', type: 'text', required: true, maxLength: 140 },
    { name: 'objective', label: 'Tujuan', type: 'textarea', maxLength: 1000 },
    {
      type: 'row',
      fields: [
        {
          name: 'startAt',
          label: 'Mulai',
          type: 'date',
          required: true,
          admin: { date: { pickerAppearance: 'dayAndTime' } },
        },
        {
          name: 'endAt',
          label: 'Selesai',
          type: 'date',
          required: true,
          admin: { date: { pickerAppearance: 'dayAndTime' } },
          validate: (v: unknown, { siblingData }: { siblingData: Record<string, unknown> }) => {
            const hasil = cekPeriode(siblingData?.startAt as string, v as string)
            return hasil
          },
        },
      ],
    },
    {
      name: 'slots',
      label: 'Slot tayang',
      type: 'relationship',
      relationTo: 'ad-slots',
      hasMany: true,
    },
    {
      name: 'agreedPrice',
      label: 'Harga disepakati (Rp)',
      type: 'number',
      required: true,
      defaultValue: 0,
      validate: rupiah(0),
    },
    {
      name: 'payments',
      label: 'Pembayaran (dicatat manual)',
      type: 'array',
      admin: {
        description:
          'Catat pembayaran yang sudah diterima. Data kartu tidak pernah disimpan di sini.',
      },
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'amount',
              label: 'Jumlah (Rp)',
              type: 'number',
              required: true,
              validate: rupiah(1),
            },
            { name: 'paidAt', label: 'Tanggal', type: 'date', required: true },
          ],
        },
        {
          type: 'row',
          fields: [
            {
              name: 'method',
              label: 'Metode',
              type: 'select',
              required: true,
              defaultValue: 'transfer',
              options: METODE_PEMBAYARAN.map((m) => ({ label: m, value: m })),
            },
            { name: 'reference', label: 'Referensi', type: 'text', maxLength: 120 },
            {
              name: 'status',
              type: 'select',
              required: true,
              defaultValue: 'menunggu',
              options: STATUS_PEMBAYARAN.map((s) => ({ label: s, value: s })),
            },
          ],
        },
      ],
    },
    {
      name: 'laporanKampanye',
      type: 'ui',
      admin: { components: { Field: '/components/admin/LaporanKampanye#LaporanKampanye' } },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'draft',
      options: STATUS_KAMPANYE.map((s) => ({ label: LABEL_STATUS_KAMPANYE[s], value: s })),
      access: hanyaLewatTransisi('status'),
      admin: { position: 'sidebar', readOnly: true },
    },
    {
      name: 'statusReason',
      label: 'Alasan status',
      type: 'text',
      access: hanyaLewatTransisi('statusReason'),
      admin: { position: 'sidebar', readOnly: true },
    },
  ],
}
