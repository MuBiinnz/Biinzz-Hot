import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'
import { s3Storage } from '@payloadcms/storage-s3'

import { Users } from './collections/Users/index'
import { Media } from './collections/Media'
import { Kategori } from './collections/Kategori'
import { Produk } from './collections/Produk/index'
import { Artikel } from './collections/Artikel/index'
import { JenisProduk, seedJenisProduk } from './collections/JenisProduk'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [Users, Media, Kategori, JenisProduk, Produk, Artikel],
  upload: { limits: { fileSize: 5 * 1024 * 1024 }, abortOnLimit: true },
  onInit: async (payload) => {
    await seedJenisProduk(payload)
  },
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URI || '',
    },
  }),
  sharp,
  plugins: [
    ...(process.env.R2_BUCKET
      ? [
          s3Storage({
            collections: { media: true },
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
