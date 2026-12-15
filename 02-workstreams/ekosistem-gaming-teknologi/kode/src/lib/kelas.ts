/** Menggabungkan nama kelas CSS, mengabaikan nilai kosong. */
export function kelas(...daftar: (string | false | null | undefined)[]): string {
  return daftar.filter(Boolean).join(' ')
}
