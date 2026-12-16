import type { FormatIklan, StatusKampanye } from './konstanta'

/** Data minimum untuk memutuskan apakah satu creative boleh tayang di satu slot (TDD §6.3). */
export interface KandidatTayang {
  adsEnabled: boolean
  slot: { id: number | string; enabled?: boolean | null; format: FormatIklan }
  campaign: {
    status: StatusKampanye
    startAt: string
    endAt: string
    slots: readonly (number | string)[]
  }
  creative: {
    approvalStatus: string
    format: FormatIklan
    media: { url: string } | null
  }
}

const waktu = (v: string) => {
  const t = new Date(v).getTime()
  return Number.isNaN(t) ? null : t
}

/**
 * Creative tayang di slot pada `now` jika dan hanya jika: iklan dinyalakan, slot aktif, slot dipilih
 * kampanye, kampanye `scheduled`/`active`, `startAt ≤ now < endAt` (UTC), creative disetujui, format
 * cocok, dan media ada.
 */
export function isCreativeEligible(k: KandidatTayang, now: Date): boolean {
  const mulai = waktu(k.campaign.startAt)
  const selesai = waktu(k.campaign.endAt)
  const t = now.getTime()
  return (
    k.adsEnabled === true &&
    k.slot.enabled === true &&
    k.campaign.slots.map(String).includes(String(k.slot.id)) &&
    (k.campaign.status === 'scheduled' || k.campaign.status === 'active') &&
    mulai !== null &&
    selesai !== null &&
    mulai <= t &&
    t < selesai &&
    k.creative.approvalStatus === 'disetujui' &&
    k.creative.format === k.slot.format &&
    !!k.creative.media?.url
  )
}

/**
 * Pilih satu item secara acak berbobot (`weight` 1–10; nilai tidak sah dianggap 1).
 * `acak` ∈ [0, 1) dapat disuntik untuk test.
 */
export function pilihBerbobot<T extends { weight?: number | null }>(
  daftar: readonly T[],
  acak: number = Math.random(),
): T | null {
  if (daftar.length === 0) return null
  const bobot = daftar.map((d) =>
    Number.isInteger(d.weight) && Number(d.weight) >= 1 && Number(d.weight) <= 10
      ? Number(d.weight)
      : 1,
  )
  const total = bobot.reduce((a, b) => a + b, 0)
  let sisa = Math.min(Math.max(acak, 0), 0.999999999) * total
  for (let i = 0; i < daftar.length; i++) {
    sisa -= bobot[i]
    if (sisa < 0) return daftar[i]
  }
  return daftar[daftar.length - 1]
}
