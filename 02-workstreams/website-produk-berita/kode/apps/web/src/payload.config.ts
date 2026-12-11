import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'
import { s3Storage } from '@payloadcms/storage-s3'

import { Users } from './collections/Users/index'
import { Media } from './collections/Media'
import { Model3D } from './collections/Model3D'
import { Beranda } from './globals/Beranda'
import { Kategori } from './collections/Kategori'
import { Produk } from './collections/Produk/index'
import { Artikel } from './collections/Artikel/index'
import { Paket } from './collections/Paket'
import { Brief } from './collections/Brief'
import { Faq } from './collections/Faq'
import { Laporan } from './collections/Laporan'
import { resendAdapter } from '@payloadcms/email-resend'
import { JenisProduk, seedJenisProduk } from './collections/JenisProduk'
import { migrations } from './migrations'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

// Dibaca saat server start (bukan dibakar saat `next build`): satu image untuk staging & produksi.
const produksi = process.env.NODE_ENV === 'production'
const situs = (() => {
  try {
    return process.env.SITE_URL?.trim() ? new URL(process.env.SITE_URL.trim()).origin : undefined
  } catch {
    return undefined // validasiEnv melaporkan nilai tidak valid saat boot
  }
})()

export default buildConfig({
  admin: {
    user: Users.slug,
    components: { beforeDashboard: ['@/components/admin/RingkasanDashboard'] },
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [Users, Media, Model3D, Kategori, JenisProduk, Produk, Paket, Artikel, Brief, Faq, Laporan],
  globals: [Beranda],
  // Batas global = yang terbesar (model 3D 15 MB); Media tetap 5 MB lewat hook-nya.
  upload: { limits: { fileSize: 15 * 1024 * 1024 }, abortOnLimit: true, responseOnLimit: 'Ukuran berkas maksimal 15 MB.' },
  onInit: async (payload) => {
    await seedJenisProduk(payload)
  },
  ...(process.env.RESEND_API_KEY
    ? {
        email: resendAdapter({
          defaultFromAddress: process.env.EMAIL_FROM || 'noreply@example.com',
          defaultFromName: 'Biinzz',
          apiKey: process.env.RESEND_API_KEY,
        }),
      }
    : {}),
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  ...(produksi && situs
    ? { serverURL: situs, cors: [situs], csrf: [situs], cookiePrefix: 'biinzz' }
    : {}),
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URI || '',
    },
    // Dev/tes memakai schema push; produksi hanya menjalankan migrasi saat start.
    push: process.env.NODE_ENV !== 'production',
    prodMigrations: migrations,
  }),
  sharp,
  plugins: [
    ...(process.env.R2_BUCKET
      ? [
          s3Storage({
            collections: { media: true, 'model-3d': true },
            bucket: process.env.R2_BUCKET,
            config: {
              region: 'auto',
              endpoint: process.env.R2_ENDPOINT,
              credentials: {
                accessKeyId: process.env.R2_ACCESS_KEY_ID || '',
                secretAccessKey: process.env.R2_SECRET_ACCESS_KEY || '',
              },
              forcePathStyle: true,
            },
          }),
        ]
      : []),
  ],
})
