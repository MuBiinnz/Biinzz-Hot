import type { CollectionConfig } from 'payload'
import { hanyaAdmin, sembunyikanDariKontributor } from '@/access'

export const Faq: CollectionConfig = {
  slug: 'faq',
  labels: { singular: 'FAQ', plural: 'FAQ' },
  admin: { useAsTitle: 'pertanyaan', hidden: sembunyikanDariKontributor },
  access: { read: () => true, create: hanyaAdmin, update: hanyaAdmin, delete: hanyaAdmin },
  fields: [
    { name: 'pertanyaan', type: 'text', required: true },
    { name: 'jawaban', type: 'textarea', required: true },
    { name: 'urutan', type: 'number', defaultValue: 0 },
  ],
}
