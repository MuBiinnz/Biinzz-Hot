import path from 'path'
import { APIError, type CollectionConfig } from 'payload'
import { isAdmin } from '@/access'
import type { User } from '@/payload-types'

const MAKS_BYTE = 15 * 1024 * 1024

const hanyaAdmin = ({ req: { user } }: { req: { user: unknown } }) => isAdmin(user as User | null)

export const Model3D: CollectionConfig = {
  slug: 'model-3d',
  labels: { singular: 'Model 3D', plural: 'Model 3D' },
  admin: { useAsTitle: 'alt', hidden: ({ user }) => (user as User | null)?.role !== 'admin' },
  access: {
    read: () => true,
    create: hanyaAdmin,
    update: hanyaAdmin,
    delete: hanyaAdmin,
  },
  hooks: {
    beforeOperation: [
      ({ req, args }) => {
        // Mengandalkan req.file.data di memori; tidak berlaku bila useTempFiles pernah diaktifkan.
        const file = req.file
        if (!file) return args
        if ((file.size ?? file.data?.length ?? 0) > MAKS_BYTE) {
          throw new APIError('Ukuran model maksimal 15 MB.', 400, undefined, true)
        }
        // Gerbang sebenarnya: 4 byte pertama GLB adalah "glTF"; mime dari klien tidak dipercaya.
        if (file.data?.subarray(0, 4).toString('latin1') !== 'glTF') {
          throw new APIError('File harus berupa model GLB.', 400, undefined, true)
        }
        return args
      },
    ],
  },
  fields: [{ name: 'alt', type: 'text', required: true }],
  upload: {
    staticDir: path.resolve(process.env.MEDIA_DIR || path.resolve(process.cwd(), 'media'), 'model-3d'),
    mimeTypes: ['model/gltf-binary', 'application/octet-stream'],
  },
}
