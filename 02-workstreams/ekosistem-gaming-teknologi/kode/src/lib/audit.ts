import type { CollectionAfterDeleteHook, GlobalAfterChangeHook, PayloadRequest } from 'payload'

/** Satu baris audit (TDD §8). `meta` tidak boleh berisi rahasia atau data pribadi. */
export async function tulisAudit(
  req: PayloadRequest,
  data: { action: string; entityType: string; entityId: number | string; meta?: unknown },
) {
  await req.payload.create({
    collection: 'audit-logs',
    overrideAccess: true,
    req,
    data: {
      actor: req.user ? Number(req.user.id) : null,
      action: data.action,
      entityType: data.entityType,
      entityId: String(data.entityId),
      meta: (data.meta ?? {}) as Record<string, unknown>,
    },
  })
}

/**
 * Field judul yang aman dicatat saat dokumen dihapus. Koleksi berisi data pribadi (lead, user,
 * notifikasi) sengaja tidak ada di sini: yang dicatat hanya id-nya.
 */
const FIELD_JUDUL: Record<string, string> = {
  articles: 'title',
  categories: 'name',
  tags: 'name',
  services: 'title',
  'portfolio-items': 'title',
  pages: 'title',
  media: 'filename',
  advertisers: 'companyName',
  campaigns: 'name',
  'ad-creatives': 'name',
}

/** Audit setiap penghapusan (TDD §8 "penghapusan apa pun"). Berjalan di transaksi yang sama. */
export const hookAuditHapus: CollectionAfterDeleteHook = async ({ collection, doc, id, req }) => {
  const field = FIELD_JUDUL[collection.slug]
  const judul = field ? (doc as Record<string, unknown>)[field] : undefined
  await tulisAudit(req, {
    action: `${collection.slug}.dihapus`,
    entityType: collection.slug,
    entityId: id ?? doc.id,
    meta: typeof judul === 'string' ? { judul } : {},
  })
  return doc
}

const FIELD_SISTEM = new Set(['id', 'globalType', 'createdAt', 'updatedAt'])
/** Saklar yang nilainya ikut dicatat (boolean, bukan data pribadi). */
const SAKLAR = ['adsEnabled', 'analyticsEnabled'] as const

const sama = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null)

/** Audit perubahan pengaturan situs (TDD §8), termasuk kill switch iklan. */
export const hookAuditPengaturan: GlobalAfterChangeHook = async ({
  doc,
  previousDoc,
  global,
  req,
}) => {
  const sebelum = (previousDoc ?? {}) as Record<string, unknown>
  const sesudah = doc as Record<string, unknown>
  const field = [...new Set([...Object.keys(sebelum), ...Object.keys(sesudah)])]
    .filter((k) => !FIELD_SISTEM.has(k) && !sama(sebelum[k], sesudah[k]))
    .sort()
  if (field.length === 0) return doc
  const meta: Record<string, unknown> = { field }
  for (const s of SAKLAR) {
    if (field.includes(s)) meta[s] = { dari: !!sebelum[s], ke: !!sesudah[s] }
  }
  await tulisAudit(req, {
    action: `${global.slug}.diubah`,
    entityType: global.slug,
    entityId: global.slug,
    meta,
  })
  return doc
}
