/**
 * Alert error produksi ke webhook chat (QA-07). Tanpa dependensi: cukup `fetch` JSON ke
 * `ALERT_WEBHOOK_URL`. Body memuat `text` (Slack, Mattermost, Google Chat) dan `content`
 * (Discord), jadi satu URL webhook dari layanan mana pun di atas langsung bekerja.
 *
 * Isi alert diambil dari entri log yang sudah disensor logger (password, token, email, cookie
 * tidak ikut). Alert dibatasi agar error berulang tidak membanjiri kanal.
 */

/** Pesan error yang sama hanya dikirim sekali per jendela ini. */
export const JEDA_ALERT_SAMA_MS = 5 * 60 * 1000
/** Batas total alert per jam, apa pun pesannya. */
export const BATAS_ALERT_PER_JAM = 20
const PANJANG_MAKS = 1500
const BATAS_WAKTU_KIRIM_MS = 5000

export class PenyaringAlert {
  private terakhir = new Map<string, number>()
  private kiriman: number[] = []
  private ditahan = 0

  /** Boleh kirim? Bila ya, kembalikan jumlah alert yang ditahan sejak kiriman terakhir. */
  izinkan(kunci: string, now = Date.now()): { boleh: false } | { boleh: true; ditahan: number } {
    this.kiriman = this.kiriman.filter((t) => now - t < 60 * 60 * 1000)
    const sebelumnya = this.terakhir.get(kunci)
    if (
      (sebelumnya !== undefined && now - sebelumnya < JEDA_ALERT_SAMA_MS) ||
      this.kiriman.length >= BATAS_ALERT_PER_JAM
    ) {
      this.ditahan++
      return { boleh: false }
    }
    for (const [k, t] of this.terakhir) if (now - t >= JEDA_ALERT_SAMA_MS) this.terakhir.delete(k)
    this.terakhir.set(kunci, now)
    this.kiriman.push(now)
    const ditahan = this.ditahan
    this.ditahan = 0
    return { boleh: true, ditahan }
  }
}

type Entri = Record<string, unknown>

/** Kunci deduplikasi: pesan log + pesan error (bukan id request yang selalu berbeda). */
export function kunciAlert(msg: string, entri: Entri): string {
  const err = entri.err as { message?: unknown } | undefined
  return `${msg}|${typeof err?.message === 'string' ? err.message : ''}`
}

export function formatAlert(
  msg: string,
  entri: Entri,
  opsi: { situs?: string; ditahan?: number } = {},
): string {
  const kepala = `🚨 [${opsi.situs ?? 'BiinzzHot'}] ${msg}`
  const ekor = opsi.ditahan ? `\n(+${opsi.ditahan} alert lain ditahan pembatas)` : ''
  let detail = Object.keys(entri).length ? `\n${JSON.stringify(entri, null, 1)}` : ''
  const sisa = PANJANG_MAKS - kepala.length - ekor.length
  if (detail.length > sisa) detail = detail.slice(0, Math.max(0, sisa - 1)) + '…'
  return kepala + detail + ekor
}

/**
 * Host situs untuk judul alert. `process.env` diteruskan utuh sebagai argumen (pola yang sama
 * dengan `getEnv`): akses langsung `process.env.NEXT_PUBLIC_*` diganti nilainya saat build,
 * padahal image Docker di-build tanpa nilai situs.
 */
export function namaSitus(sumber: Record<string, string | undefined>): string | undefined {
  try {
    return new URL(sumber.NEXT_PUBLIC_SITE_URL ?? '').host || undefined
  } catch {
    return undefined
  }
}

const penyaring = new PenyaringAlert()

/**
 * Kirim alert untuk entri log level error. Tidak pernah melempar: kegagalan kirim hanya
 * ditulis ke stderr (bukan lewat logger, agar tidak berulang).
 */
export async function kirimAlert(
  msg: string,
  entri: Entri,
  opsi: { url?: string; penyaring?: PenyaringAlert; fetcher?: typeof fetch } = {},
): Promise<void> {
  const url = opsi.url ?? process.env.ALERT_WEBHOOK_URL
  if (!url) return
  const izin = (opsi.penyaring ?? penyaring).izinkan(kunciAlert(msg, entri))
  if (!izin.boleh) return
  const teks = formatAlert(msg, entri, { situs: namaSitus(process.env), ditahan: izin.ditahan })
  try {
    const res = await (opsi.fetcher ?? fetch)(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: teks, content: teks }),
      signal: AbortSignal.timeout(BATAS_WAKTU_KIRIM_MS),
    })
    if (!res.ok) process.stderr.write(`alert webhook menjawab ${res.status}\n`)
  } catch (err) {
    process.stderr.write(`alert webhook gagal: ${(err as Error).name}\n`)
  }
}
