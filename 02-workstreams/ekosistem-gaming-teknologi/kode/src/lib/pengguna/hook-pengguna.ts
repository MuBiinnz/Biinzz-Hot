import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  CollectionBeforeDeleteHook,
  PayloadRequest,
} from 'payload'

import { perubahanSensitif } from '@/domain/pengguna/audit-pengguna'
import { logger } from '@/lib/logger'

import { buatUndangan, emailTerpasang } from './undangan'

async function catatAudit(
  req: PayloadRequest,
  action: string,
  entityId: number | string,
  meta: Record<string, unknown>,
) {
  await req.payload.create({
    collection: 'audit-logs',
    overrideAccess: true,
    req,
    data: {
      actor: req.user ? Number(req.user.id) : null,
      action,
      entityType: 'users',
      entityId: String(entityId),
      meta,
    },
  })
}

/**
 * Audit akun (TDD §8) dan undangan otomatis: akun yang dibuat admin langsung dikirimi email
 * set-password bila email terpasang. Tanpa email, admin memakai tombol "Buat tautan undangan".
 */
export const hookPenggunaSetelahUbah: CollectionAfterChangeHook = async ({
  doc,
  previousDoc,
  operation,
  req,
}) => {
  if (operation === 'create') {
    await catatAudit(req, 'pengguna.dibuat', doc.id, { peran: doc.role })
    if (req.user && emailTerpasang(req.payload)) {
      try {
        await buatUndangan(req.payload, doc, req)
      } catch (err) {
        // Akun tetap dibuat; admin bisa membuat tautan ulang dari panel.
        logger.error('email undangan gagal dikirim', { pengguna: doc.id, err })
      }
    }
    return doc
  }
  for (const p of perubahanSensitif(previousDoc ?? {}, doc)) {
    await catatAudit(req, p.action, doc.id, p.meta)
  }
  return doc
}

/**
 * Notifikasi wajib punya penerima (FK `recipient` NOT NULL), jadi ikut dihapus bersama akunnya.
 * Tanpa ini, menghapus akun yang pernah menerima notifikasi gagal di database.
 */
export const hookPenggunaSebelumHapus: CollectionBeforeDeleteHook = async ({ id, req }) => {
  await req.payload.delete({
    collection: 'notifications',
    where: { recipient: { equals: id } },
    overrideAccess: true,
    req,
  })
}

export const hookPenggunaSetelahHapus: CollectionAfterDeleteHook = async ({ doc, req }) => {
  await catatAudit(req, 'pengguna.dihapus', doc.id, { peran: doc.role })
  return doc
}
