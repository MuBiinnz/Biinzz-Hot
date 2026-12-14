export const REQUEST_ID_HEADER = 'x-request-id'

const FORMAT_AMAN = /^[A-Za-z0-9._-]{8,128}$/

/** Pakai ID dari proxy depan (mis. Caddy) bila formatnya aman; selain itu buat UUID baru. */
export function resolveRequestId(masuk: string | null | undefined): string {
  return masuk && FORMAT_AMAN.test(masuk) ? masuk : crypto.randomUUID()
}
