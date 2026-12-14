const PANJANG_MAKS = 80

/** Slug URL: huruf kecil, tanpa diakritik, kata dipisah tanda hubung, maks. 80 karakter. */
export function buatSlug(teks: string): string {
  return teks
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, PANJANG_MAKS)
    .replace(/-+$/g, '')
}
