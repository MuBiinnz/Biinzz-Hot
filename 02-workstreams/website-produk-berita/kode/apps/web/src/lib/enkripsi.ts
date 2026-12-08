import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'

function ambilKunci(): Buffer {
  const kunci = Buffer.from(process.env.PAYOUT_ENCRYPTION_KEY ?? '', 'base64')
  if (kunci.length !== 32) {
    throw new Error('PAYOUT_ENCRYPTION_KEY harus base64 dari 32 byte')
  }
  return kunci
}

export function enkripsi(teks: string): string {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', ambilKunci(), iv)
  const data = Buffer.concat([cipher.update(teks, 'utf8'), cipher.final()])
  return [iv, cipher.getAuthTag(), data].map((b) => b.toString('base64')).join(':')
}

export function dekripsi(sandi: string): string {
  const [iv, tag, data] = sandi.split(':').map((b) => Buffer.from(b, 'base64'))
  if (!iv || !tag || !data) throw new Error('Format sandi tidak valid')
  const decipher = createDecipheriv('aes-256-gcm', ambilKunci(), iv)
  decipher.setAuthTag(tag)
  return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8')
}
