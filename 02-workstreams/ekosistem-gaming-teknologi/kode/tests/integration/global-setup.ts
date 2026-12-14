import 'dotenv/config'
import pg from 'pg'

import { urlDbTest } from './db-test'

/** Membuat ulang database test dari nol agar setiap run deterministik. */
export default async function setup() {
  const target = new URL(urlDbTest())
  const namaDb = target.pathname.slice(1)
  if (!/^[a-z0-9_]+_test$/.test(namaDb)) {
    throw new Error(
      `Menolak membuat ulang database "${namaDb}": nama DB test harus berakhiran _test.`,
    )
  }

  const admin = new URL(target)
  admin.pathname = '/postgres'
  const client = new pg.Client({ connectionString: admin.toString() })
  await client.connect()
  try {
    await client.query(`DROP DATABASE IF EXISTS "${namaDb}" WITH (FORCE)`)
    await client.query(`CREATE DATABASE "${namaDb}"`)
  } finally {
    await client.end()
  }
}
