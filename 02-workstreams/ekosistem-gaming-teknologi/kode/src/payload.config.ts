import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { AdCreatives } from './collections/AdCreatives'
import { AdEvents } from './collections/AdEvents'
import { AdSlots } from './collections/AdSlots'
import { Advertisers } from './collections/Advertisers'
import { Articles } from './collections/Articles'
import { AuditLogs } from './collections/AuditLogs'
import { Campaigns } from './collections/Campaigns'
import { Categories } from './collections/Categories'
import { ContactLeads } from './collections/ContactLeads'
import { EditorialReviews } from './collections/EditorialReviews'
import { Notifications } from './collections/Notifications'
import { Pages } from './collections/Pages'
import { PortfolioItems } from './collections/PortfolioItems'
import { Services } from './collections/Services'
import { Tags } from './collections/Tags'
import { Users } from './collections/Users'
import { Media, UKURAN_MAKS_MEDIA } from './collections/Media'
import { SiteSettings } from './globals/SiteSettings'
import { jobs } from './jobs'
import { getEnv } from './lib/env'
import { pastikanSlotIklan } from './lib/iklan/slot'
import { logger } from './lib/logger'
import { migrations } from './migrations'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)
const env = getEnv()

export default buildConfig({
  admin: {
    user: Users.slug,
    components: {
      beforeDashboard: ['/components/admin/DasborEditorial#DasborEditorial'],
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [
    Users,
    Media,
    Articles,
    EditorialReviews,
    Categories,
    Tags,
    Services,
    PortfolioItems,
    Pages,
    ContactLeads,
    Advertisers,
    Campaigns,
    AdCreatives,
    AdSlots,
    AdEvents,
    AuditLogs,
    Notifications,
  ],
  globals: [SiteSettings],
  jobs,
  upload: { limits: { fileSize: UKURAN_MAKS_MEDIA } },
  editor: lexicalEditor(),
  // GraphQL tidak dipakai (TDD §7.3, asumsi A7): memperkecil permukaan serangan.
  graphQL: { disable: true },
  secret: env.PAYLOAD_SECRET,
  // CSRF (TDD §9): cookie sesi hanya diterima dari origin situs sendiri.
  csrf: [new URL(env.NEXT_PUBLIC_SITE_URL).origin],
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: env.DATABASE_URL,
    },
    // Dev memakai push otomatis; production menjalankan migrasi saat start (TDD §11.4).
    prodMigrations: migrations,
  }),
  sharp,
  // Log bawaan Payload (pino) ikut disensor: TDD §8.
  logger: {
    options: {
      level: process.env.LOG_LEVEL ?? 'info',
      redact: {
        paths: [
          'req.headers.authorization',
          'req.headers.cookie',
          '*.password',
          '*.token',
          '*.email',
          '*.secret',
        ],
        censor: '[REDACTED]',
      },
    },
  },
  // Slot iklan dipasang di kode halaman, jadi wajib ada di setiap DB (dev push, test, production).
  onInit: async (payload) => {
    try {
      await pastikanSlotIklan(payload)
    } catch (err) {
      logger.error('gagal memastikan slot iklan', { err })
    }
  },
  plugins: [],
})
