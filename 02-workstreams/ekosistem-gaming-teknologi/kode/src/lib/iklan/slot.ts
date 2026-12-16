import type { Payload } from 'payload'

import { SLOT_IKLAN } from '@/domain/iklan/konstanta'
import { logger } from '@/lib/logger'

/**
 * Memastikan setiap slot di `SLOT_IKLAN` ada di DB (dipanggil saat Payload mulai). Idempoten: slot yang
 * sudah ada tidak diubah, sehingga pengaturan admin (aktif/ukuran) tetap.
 */
export async function pastikanSlotIklan(payload: Payload): Promise<number> {
  const { docs } = await payload.find({
    collection: 'ad-slots',
    overrideAccess: true,
    pagination: false,
    depth: 0,
    select: { key: true },
  })
  const ada = new Set(docs.map((d) => d.key))
  let dibuat = 0
  for (const slot of SLOT_IKLAN) {
    if (ada.has(slot.key)) continue
    await payload.create({
      collection: 'ad-slots',
      overrideAccess: true,
      data: { ...slot, enabled: true },
    })
    dibuat++
  }
  if (dibuat) logger.info('slot iklan dibuat', { dibuat })
  return dibuat
}
