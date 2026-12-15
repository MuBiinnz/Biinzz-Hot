import config from '@payload-config'
import { getPayload } from 'payload'
import { cache } from 'react'

import type { SiteSetting } from '@/payload-types'

import { logger } from './logger'

export type PengaturanSitus = Pick<
  SiteSetting,
  'siteName' | 'tagline' | 'hero' | 'kontak' | 'sosial' | 'defaultSeo'
>

const BAWAAN: PengaturanSitus = {
  siteName: 'BiinzzHot',
  tagline: null,
  hero: {},
  kontak: {},
  sosial: [],
  defaultSeo: {},
}

/**
 * Pengaturan situs untuk layout publik. Bila DB tidak bisa dihubungi (mis. saat build tanpa DB),
 * situs tetap tampil dengan nilai bawaan dan kejadiannya dicatat.
 */
export const ambilPengaturanSitus = cache(async (): Promise<PengaturanSitus> => {
  try {
    const payload = await getPayload({ config })
    const s = await payload.findGlobal({ slug: 'site-settings', depth: 1 })
    return {
      siteName: s.siteName,
      tagline: s.tagline,
      hero: s.hero,
      kontak: s.kontak,
      sosial: s.sosial,
      defaultSeo: s.defaultSeo,
    }
  } catch (err) {
    logger.warn('pengaturan situs gagal dimuat, memakai nilai bawaan', { err })
    return BAWAAN
  }
})
