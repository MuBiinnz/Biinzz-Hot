/** True bila nilai adalah URL absolut ber-skema http atau https. */
export function apakahUrlHttp(nilai: string): boolean {
  try {
    const u = new URL(nilai)
    return u.protocol === 'http:' || u.protocol === 'https:'
  } catch {
    return false
  }
}

/** Validator field Payload: kosong lolos (pakai `required` untuk wajib), selain itu harus http(s). */
export const validasiUrlHttp = (nilai: unknown): true | string =>
  nilai == null || nilai === '' || (typeof nilai === 'string' && apakahUrlHttp(nilai))
    ? true
    : 'Harus URL lengkap yang diawali http:// atau https://'

/**
 * href yang aman dirender dari konten penulis: http(s), mailto, tel, path internal (`/…`),
 * atau anchor (`#…`). Selain itu (mis. `javascript:`, `data:`, `//host`) menghasilkan null.
 */
export function hrefAman(nilai: string | null | undefined): string | null {
  if (!nilai) return null
  const v = nilai.trim()
  if (v.startsWith('#')) return v
  if (v.startsWith('/')) return v.startsWith('//') || v.startsWith('/\\') ? null : v
  try {
    const u = new URL(v)
    return ['http:', 'https:', 'mailto:', 'tel:'].includes(u.protocol) ? v : null
  } catch {
    return null
  }
}

/** True bila href mengarah ke situs lain (perlu rel noopener dan label tab baru bila dibuka di tab baru). */
export const hrefEksternal = (href: string) => /^https?:\/\//i.test(href)
