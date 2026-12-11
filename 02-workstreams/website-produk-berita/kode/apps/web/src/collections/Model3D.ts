import path from 'path'
import { APIError, type CollectionConfig } from 'payload'
import { isAdmin } from '@/access'
import type { User } from '@/payload-types'

const MAKS_BYTE = 15 * 1024 * 1024

const SALAH_GLB = 'File harus berupa model GLB.'
const SALAH_EKSTERNAL = 'Model GLB tidak boleh merujuk berkas eksternal.'

/** Memeriksa chunk JSON GLB; mengembalikan pesan galat, atau null bila aman. */
export function periksaIsiGlb(data: Buffer | undefined): string | null {
  if (!data || data.length < 20) return SALAH_GLB
  if (data.readUInt32LE(16) !== 0x4e4f534a) return SALAH_GLB
  const panjang = data.readUInt32LE(12)
  if (20 + panjang > data.length) return SALAH_GLB
  let json: { images?: { uri?: unknown }[]; buffers?: { uri?: unknown }[] }
  try {
    json = JSON.parse(data.subarray(20, 20 + panjang).toString('utf8'))
  } catch {
    return SALAH_GLB
  }
  if (!json || typeof json !== 'object') return SALAH_GLB
  if (json.images !== undefined && !Array.isArray(json.images)) return SALAH_GLB
  if (json.buffers !== undefined && !Array.isArray(json.buffers)) return SALAH_GLB
  const luar = [...(json.images ?? []), ...(json.buffers ?? [])].some(
    (x) => x && x.uri !== undefined && !(typeof x.uri === 'string' && x.uri.startsWith('data:')),
  )
  return luar ? SALAH_EKSTERNAL : null
}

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
        const galat = periksaIsiGlb(file.data)
        if (galat) throw new APIError(galat, 400, undefined, true)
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
