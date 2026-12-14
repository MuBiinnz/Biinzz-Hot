/**
 * Seed data pengembangan. JANGAN dijalankan di production.
 * Pakai: npm run seed:dev
 *
 * Membuat akun super-admin dev bila belum ada pengguna. Password dibuat acak dan
 * dicetak SEKALI ke terminal, tidak pernah disimpan di repo.
 */
import config from '@payload-config'
import { randomBytes } from 'crypto'
import { getPayload } from 'payload'

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Seed dev menolak berjalan di production.')
  }
  const payload = await getPayload({ config })

  const { totalDocs } = await payload.count({ collection: 'users', overrideAccess: true })
  if (totalDocs > 0) {
    payload.logger.info(`Seed dilewati: sudah ada ${totalDocs} pengguna.`)
  } else {
    const email = process.env.SEED_ADMIN_EMAIL || 'admin@biinzzhot.local'
    const password = randomBytes(12).toString('base64url')
    await payload.create({
      collection: 'users',
      overrideAccess: true,
      data: { name: 'Super Admin Dev', email, password, role: 'super-admin', status: 'aktif' },
    })
    // Sengaja ke stdout langsung (bukan logger), karena logger menyensor key "password".
    process.stdout.write(
      `\nSuper-admin dev dibuat:\n  email   : ${email}\n  password: ${password}\n\n`,
    )
  }

  await payload.updateGlobal({
    slug: 'site-settings',
    overrideAccess: true,
    data: {
      siteName: 'BiinzzHot',
      tagline: 'Berita gaming & teknologi, serta jasa website dan aplikasi.',
    },
  })
  payload.logger.info('Seed dev selesai.')
}

// Top-level await: `payload run` hanya meng-import file ini lalu keluar,
// jadi seed harus selesai sebelum import selesai. Error diteruskan ke runner (exit 1).
await main()
