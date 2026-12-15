import type { CollectionConfig } from 'payload'

import { bacaPublik, kelolaEditorPlus } from '@/access/editorial'
import { hookSlugUnik } from '@/lib/slug-unik'

export const Tags: CollectionConfig = {
  slug: 'tags',
  labels: { singular: 'Tag', plural: 'Tag' },
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'slug'] },
  defaultSort: 'name',
  access: {
    read: bacaPublik,
    create: kelolaEditorPlus,
    update: kelolaEditorPlus,
    delete: kelolaEditorPlus,
  },
  hooks: {
    beforeValidate: [hookSlugUnik('tags', 'slug', 'name')],
  },
  fields: [
    { name: 'name', label: 'Nama', type: 'text', required: true, maxLength: 40 },
    {
      name: 'slug',
      type: 'text',
      unique: true,
      index: true,
      admin: { description: 'Otomatis dari nama bila dikosongkan.' },
    },
  ],
}
