import 'dotenv/config'

import { urlDbTest } from './db-test'

// Harus berjalan sebelum payload.config di-import: config membaca env saat dimuat.
process.env.DATABASE_URL = urlDbTest()
process.env.PAYLOAD_SECRET ||= 'test-secret-test-secret-test-secret-0000'
process.env.LOG_LEVEL ||= 'warn'
