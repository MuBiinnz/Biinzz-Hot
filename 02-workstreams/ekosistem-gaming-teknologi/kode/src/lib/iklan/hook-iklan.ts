import { APIError, type CollectionAfterChangeHook, type CollectionBeforeDeleteHook } from 'payload'

import { totalLunas, type Pembayaran } from '@/domain/iklan/konstanta'

const tolakHapus = (pesan: string) => new APIError(pesan, 409, undefined, true)

/** Pengiklan yang masih punya kampanye tidak bisa dihapus (nonaktifkan saja). */
export const hookPengiklanSebelumHapus: CollectionBeforeDeleteHook = async ({ id, req }) => {
  const { totalDocs } = await req.payload.count({
    collection: 'campaigns',
    where: { advertiser: { equals: id } },
    overrideAccess: true,
    req,
  })
  if (totalDocs > 0)
    throw tolakHapus('Pengiklan ini masih punya kampanye. Ubah statusnya menjadi nonaktif.')
}

/**
 * Hanya kampanye draf tanpa creative yang bisa dihapus (TDD §4.2: kampanye yang pernah tayang
 * cukup dibatalkan atau diselesaikan, agar laporan dan event tetap utuh).
 */
export const hookKampanyeSebelumHapus: CollectionBeforeDeleteHook = async ({ id, req }) => {
  const kampanye = await req.payload.findByID({
    collection: 'campaigns',
    id,
    depth: 0,
    overrideAccess: true,
    select: { status: true },
    req,
  })
  if (kampanye.status !== 'draft')
    throw tolakHapus('Hanya kampanye berstatus draf yang bisa dihapus. Batalkan kampanye ini.')
  const { totalDocs } = await req.payload.count({
    collection: 'ad-creatives',
    where: { campaign: { equals: id } },
    overrideAccess: true,
    req,
  })
  if (totalDocs > 0) throw tolakHapus('Hapus dulu creative milik kampanye ini.')
}

const ringkasBayar = (p: readonly Pembayaran[] | null | undefined) =>
  JSON.stringify((p ?? []).map((x) => [x.amount ?? null, x.status ?? null]))

/** Audit pencatatan pembayaran (TDD §8). Meta hanya jumlah, tanpa nomor referensi. */
export const hookKampanyeAuditBayar: CollectionAfterChangeHook = async ({
  doc,
  previousDoc,
  operation,
  req,
}) => {
  const lama = operation === 'create' ? [] : (previousDoc?.payments ?? [])
  const baru = doc.payments ?? []
  if (ringkasBayar(lama) === ringkasBayar(baru)) return doc
  await req.payload.create({
    collection: 'audit-logs',
    overrideAccess: true,
    req,
    data: {
      actor: req.user?.id ?? null,
      action: 'kampanye.pembayaran',
      entityType: 'campaigns',
      entityId: String(doc.id),
      meta: {
        entri: baru.length,
        totalLunas: totalLunas(baru),
        agreedPrice: doc.agreedPrice ?? null,
      },
    },
  })
  return doc
}

/** Creative yang sudah punya event tidak bisa dihapus: laporan kampanye harus tetap utuh. */
export const hookCreativeSebelumHapus: CollectionBeforeDeleteHook = async ({ id, req }) => {
  const { totalDocs } = await req.payload.count({
    collection: 'ad-events',
    where: { creative: { equals: id } },
    overrideAccess: true,
    req,
  })
  if (totalDocs > 0)
    throw tolakHapus('Creative ini sudah tayang dan tercatat di laporan. Ubah persetujuannya saja.')
}
