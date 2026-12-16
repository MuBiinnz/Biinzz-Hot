import {
  APIError,
  type CollectionAfterErrorHook,
  type CollectionBeforeOperationHook,
} from 'payload'

import { PembatasEvent } from '@/domain/iklan/metrik'
import { tulisAudit } from '@/lib/audit'
import { getEnv } from '@/lib/env'
import { ambilIp, hashIp } from '@/lib/lead/keamanan'

/**
 * Lapisan kedua di atas kunci akun Payload (5× gagal → 10 menit, TDD §9 "brute force login"):
 * batas per IP agar penyerang tidak bisa mencoba banyak akun dari satu alamat.
 * Hanya berlaku untuk request HTTP (REST); Local API adalah kode server sendiri.
 * Memori satu proses Node, sesuai deploy satu server (TDD §11).
 */
export const JENDELA_LOGIN_MS = 15 * 60 * 1000
export const BATAS_GAGAL_LOGIN_PER_IP = 10
export const BATAS_LUPA_SANDI_PER_IP = 5

const gagalLogin = new PembatasEvent(BATAS_GAGAL_LOGIN_PER_IP, JENDELA_LOGIN_MS, 10_000)
const lupaSandi = new PembatasEvent(BATAS_LUPA_SANDI_PER_IP, JENDELA_LOGIN_MS, 10_000)

export const PESAN_TERLALU_SERING =
  'Terlalu banyak percobaan dari jaringan Anda. Coba lagi dalam 15 menit.'

export const hookBatasLoginPerIp: CollectionBeforeOperationHook = ({ args, operation, req }) => {
  if (req.payloadAPI !== 'REST') return args
  const ip = ambilIp(req.headers)
  const now = Date.now()
  if (operation === 'login' && gagalLogin.penuh(ip, now)) {
    throw new APIError(PESAN_TERLALU_SERING, 429, null, true)
  }
  if (operation === 'forgotPassword' && !lupaSandi.boleh(ip, now)) {
    throw new APIError(PESAN_TERLALU_SERING, 429, null, true)
  }
  return args
}

/** Alasan gagal yang dicatat; error lain (validasi isian kosong, 429) tidak dihitung. */
function alasanGagal(error: Error): string | null {
  if (error.name === 'AuthenticationError') return 'kredensial_salah'
  if (error.name === 'LockedAuth') return 'akun_terkunci'
  if (error instanceof APIError && error.status === 403) return 'akun_nonaktif'
  return null
}

/**
 * Login gagal dihitung untuk batas per IP dan dicatat di Log audit (TDD §8 "login gagal
 * berulang"). Tanpa email atau IP mentah: yang disimpan id akun (bila ada) dan hash IP.
 */
export const hookAuditLoginGagal: CollectionAfterErrorHook = async ({ error, req }) => {
  if (req.payloadAPI !== 'REST' || !req.pathname?.endsWith('/login')) return
  const alasan = alasanGagal(error)
  if (!alasan) return

  const ip = ambilIp(req.headers)
  gagalLogin.boleh(ip, Date.now())

  try {
    const email = typeof req.data?.email === 'string' ? req.data.email.toLowerCase().trim() : ''
    const akun = email
      ? await req.payload.find({
          collection: 'users',
          where: { email: { equals: email } },
          limit: 1,
          depth: 0,
          overrideAccess: true,
          pagination: false,
        })
      : null
    await tulisAudit(req, {
      action: 'users.login_gagal',
      entityType: 'users',
      entityId: akun?.docs[0]?.id ?? '-',
      meta: { alasan, ip: hashIp(ip, getEnv().PAYLOAD_SECRET).slice(0, 16) },
    })
  } catch (err) {
    // Audit tidak boleh mengubah respons login; cukup dicatat di log server.
    req.payload.logger.error({ err }, 'gagal menulis audit login gagal')
  }
}
