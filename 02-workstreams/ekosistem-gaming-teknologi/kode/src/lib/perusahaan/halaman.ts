/** Halaman CMS yang punya route publik. Label dipakai di menu/footer bila halamannya terbit. */
export const SLUG_HALAMAN = {
  tentang: 'Tentang',
  'kebijakan-privasi': 'Kebijakan Privasi',
  syarat: 'Syarat Penggunaan',
  'kebijakan-editorial': 'Kebijakan Editorial',
  'kebijakan-iklan': 'Kebijakan Iklan',
} as const

export type SlugHalaman = keyof typeof SLUG_HALAMAN

export const SLUG_LEGAL: SlugHalaman[] = [
  'kebijakan-privasi',
  'syarat',
  'kebijakan-editorial',
  'kebijakan-iklan',
]
