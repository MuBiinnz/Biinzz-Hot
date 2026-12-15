import { revalidateTag } from 'next/cache'
import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  GlobalAfterChangeHook,
} from 'payload'

import { TAG_KONTEN } from './cache'
import { logger } from './logger'

/**
 * Hapus cache konten publik sekarang juga (`expire: 0`): request berikutnya membaca DB,
 * jadi perubahan dari admin tampil dalam hitungan detik. Di luar runtime Next (seed, CLI)
 * tidak ada cache yang perlu dihapus; kejadiannya hanya dicatat.
 */
export function revalidasiKonten(sumber: string): void {
  try {
    revalidateTag(TAG_KONTEN, { expire: 0 })
    logger.debug('cache konten dihapus', { sumber })
  } catch (err) {
    logger.debug('revalidasi dilewati (di luar runtime Next)', { sumber, err })
  }
}

export const hookRevalidasiUbah: CollectionAfterChangeHook = ({ doc, collection }) => {
  revalidasiKonten(collection.slug)
  return doc
}

export const hookRevalidasiHapus: CollectionAfterDeleteHook = ({ doc, collection }) => {
  revalidasiKonten(collection.slug)
  return doc
}

export const hookRevalidasiGlobal: GlobalAfterChangeHook = ({ doc, global }) => {
  revalidasiKonten(global.slug)
  return doc
}

/** Field user yang tampil publik (profil penulis). Perubahan lain (sesi, peran) tidak menghapus cache. */
const FIELD_USER_PUBLIK = ['name', 'slugPenulis', 'bio', 'avatar'] as const

export const hookRevalidasiPenulis: CollectionAfterChangeHook = ({
  doc,
  previousDoc,
  operation,
}) => {
  const berubah =
    operation === 'update' &&
    FIELD_USER_PUBLIK.some((f) => JSON.stringify(doc?.[f]) !== JSON.stringify(previousDoc?.[f]))
  if (berubah) revalidasiKonten('users')
  return doc
}
