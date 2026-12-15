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
