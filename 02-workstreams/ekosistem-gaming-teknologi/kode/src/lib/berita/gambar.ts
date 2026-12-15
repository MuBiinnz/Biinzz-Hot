import type { Media } from '@/payload-types'

type UkuranMedia = 'w400' | 'w800' | 'w1200' | 'w1600'

/** Pilih ukuran turunan media (jatuh ke file asli bila ukuran itu tidak dibuat). */
export function gambarMedia(media: Media | number | null | undefined, ukuran: UkuranMedia) {
  if (!media || typeof media !== 'object') return null
  const turunan = media.sizes?.[ukuran]
  const sumber = turunan?.url ? turunan : media
  if (!sumber.url || !sumber.width || !sumber.height) return null
  return { url: sumber.url, width: sumber.width, height: sumber.height, alt: media.alt ?? '' }
}
