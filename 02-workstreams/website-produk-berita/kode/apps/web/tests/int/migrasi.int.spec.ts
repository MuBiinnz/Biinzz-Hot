import { Client, type Pool } from 'pg'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { describe, expect, it } from 'vitest'

function uriServer(nama: string): string {
  const url = new URL(process.env.DATABASE_URI_TEST || '')
  url.pathname = `/${nama}`
  return url.toString()
}

async function jumlahTabel(uri: string): Promise<number> {
  const klien = new Client({ connectionString: uri })
  await klien.connect()
  try {
    const res = await klien.query(
      "select count(*)::int as n from information_schema.tables where table_schema = 'public'",
    )
    return res.rows[0].n
  } finally {
    await klien.end()
  }
}

describe('migrasi', () => {
  it('migrasi dua kali pada database kosong: pertama membuat tabel, kedua tidak mengubah apa pun', async () => {
    const nama = `biinzz_migrasi_${Math.random().toString(36).slice(2, 10)}`
    const admin = new Client({ connectionString: uriServer('postgres') })
    await admin.connect()
    await admin.query(`create database ${nama}`)
    try {
      const uri = uriServer(nama)
      expect(await jumlahTabel(uri)).toBe(0)

      const { getPayload } = await import('payload')
      const { default: config } = await import('@/payload.config')
      const dasar = await config
      const payload = await getPayload({
        key: nama,
        config: Promise.resolve({
          ...dasar,
          onInit: undefined,
          db: postgresAdapter({ pool: { connectionString: uri }, push: false }),
        } as unknown as typeof dasar),
      })
      try {
        await payload.db.migrate()
        const setelahPertama = await jumlahTabel(uri)
        expect(setelahPertama).toBeGreaterThan(10)
        const klien = new Client({ connectionString: uri })
        await klien.connect()
        const hitungBaris = async () =>
          (await klien.query('select count(*)::int as n from payload_migrations')).rows[0].n
        const barisPertama = await hitungBaris()
        expect(barisPertama).toBeGreaterThan(0)

        await payload.db.migrate()
        expect(await jumlahTabel(uri)).toBe(setelahPertama)
        expect(await hitungBaris()).toBe(barisPertama)
        await klien.end()
      } finally {
        // Adapter menahan satu koneksi sampai proses selesai; DROP ... WITH (FORCE) memutusnya.
        // Error pemutusan itu diharapkan, jadi ditelan agar tidak menjadi unhandled error.
        ;(payload.db as unknown as { pool?: Pool }).pool?.on('error', () => {})
        await payload.destroy()
      }
    } finally {
      await admin.query(`drop database if exists ${nama} with (force)`)
      await admin.end()
    }
  })

  it('down() migrasi f6_model_3d berhasil pada database nyata, lalu migrasi naik lagi', async () => {
    const nama = `biinzz_migrasi_${Math.random().toString(36).slice(2, 10)}`
    const admin = new Client({ connectionString: uriServer('postgres') })
    await admin.connect()
    await admin.query(`create database ${nama}`)
    try {
      const uri = uriServer(nama)
      const { getPayload } = await import('payload')
      const { default: config } = await import('@/payload.config')
      const dasar = await config
      const payload = await getPayload({
        key: nama,
        config: Promise.resolve({
          ...dasar,
          onInit: undefined,
          db: postgresAdapter({ pool: { connectionString: uri }, push: false }),
        } as unknown as typeof dasar),
      })
      try {
        await payload.db.migrate()
        const ada = async (tabel: string) => {
          const k = new Client({ connectionString: uri })
          await k.connect()
          try {
            return (await k.query('select to_regclass($1) as t', [`public.${tabel}`])).rows[0].t !== null
          } finally {
            await k.end()
          }
        }
        expect(await ada('model_3d')).toBe(true)
        const f6 = await import('@/migrations/20261208_084351_f6_model_3d')
        const drizzle = (payload.db as unknown as { drizzle: unknown }).drizzle
        await f6.down({ db: drizzle, payload, req: {} } as never)
        expect(await ada('model_3d')).toBe(false)
        expect(await ada('beranda')).toBe(false)
        await f6.up({ db: drizzle, payload, req: {} } as never)
        expect(await ada('model_3d')).toBe(true)
      } finally {
        ;(payload.db as unknown as { pool?: Pool }).pool?.on('error', () => {})
        await payload.destroy()
      }
    } finally {
      await admin.query(`drop database if exists ${nama} with (force)`)
      await admin.end()
    }
  })
})
