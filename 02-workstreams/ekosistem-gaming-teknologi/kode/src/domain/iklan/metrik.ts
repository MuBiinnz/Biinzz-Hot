import { createHash, createHmac, timingSafeEqual } from 'crypto'

/**
 * Event & metrik iklan (TDD §6.4). Fungsi murni (kriptografi Node, tanpa I/O): token tayang
 * bertanda tangan, kunci dedupe, hash pengunjung bergaram harian, filter bot, rate limit, CTR.
 * Tidak ada cookie dan IP tidak pernah disimpan.
 */

export const MASA_TOKEN_MS = 30 * 60 * 1000
/** Toleransi jam server yang sedikit berbeda (token "dari masa depan"). */
const TOLERANSI_MS = 60 * 1000
export const JENDELA_DEDUPE_MS = 30 * 60 * 1000
export const BATAS_EVENT_PER_MENIT = 60

export type JenisEvent = 'impression' | 'click'

/** Isi token: siapa yang ditayangkan di mana, kapan. */
export interface IsiToken {
  creativeId: number
  campaignId: number
  slotKey: string
  issuedAt: number
}

const b64 = (b: Buffer | string) => Buffer.from(b).toString('base64url')

/** Kunci HMAC khusus token iklan, diturunkan dari rahasia aplikasi (bukan rahasia itu sendiri). */
const kunciToken = (rahasia: string) =>
  createHmac('sha256', rahasia).update('iklan:token:v1').digest()

const tanda = (data: string, rahasia: string) =>
  b64(createHmac('sha256', kunciToken(rahasia)).update(data).digest())

/** Token = base64url(JSON) "." base64url(HMAC-SHA256). Aman dipakai di path URL. */
export function buatToken(isi: IsiToken, rahasia: string): string {
  const data = b64(
    JSON.stringify({ c: isi.creativeId, k: isi.campaignId, s: isi.slotKey, t: isi.issuedAt }),
  )
  return `${data}.${tanda(data, rahasia)}`
}

/**
 * Token kedaluwarsa tetap membawa isinya (tanda tangannya sah): klik lama masih bisa diarahkan ke
 * tujuan, hanya tidak dihitung.
 */
export type HasilToken =
  | { ok: true; isi: IsiToken }
  | { ok: false; alasan: 'kedaluwarsa'; isi: IsiToken }
  | { ok: false; alasan: 'format' | 'tanda' }

/** Memeriksa tanda tangan (waktu-konstan) lalu masa berlaku 30 menit. */
export function bacaToken(token: string, rahasia: string, now: number): HasilToken {
  if (typeof token !== 'string' || token.length > 512) return { ok: false, alasan: 'format' }
  const [data, sig, lebih] = token.split('.')
  if (!data || !sig || lebih !== undefined) return { ok: false, alasan: 'format' }
  const harap = Buffer.from(tanda(data, rahasia))
  const dapat = Buffer.from(sig)
  if (harap.length !== dapat.length || !timingSafeEqual(harap, dapat)) {
    return { ok: false, alasan: 'tanda' }
  }
  let mentah: { c?: unknown; k?: unknown; s?: unknown; t?: unknown }
  try {
    mentah = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'))
  } catch {
    return { ok: false, alasan: 'format' }
  }
  const { c, k, s, t } = mentah
  if (
    !Number.isInteger(c) ||
    !Number.isInteger(k) ||
    typeof s !== 'string' ||
    !Number.isInteger(t)
  ) {
    return { ok: false, alasan: 'format' }
  }
  const terbit = t as number
  const isi = { creativeId: c as number, campaignId: k as number, slotKey: s, issuedAt: terbit }
  if (terbit > now + TOLERANSI_MS || now - terbit > MASA_TOKEN_MS) {
    return { ok: false, alasan: 'kedaluwarsa', isi }
  }
  return { ok: true, isi }
}

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex')

/** Garam harian (UTC) yang dirotasi otomatis: hash pengunjung kemarin tidak bisa dicocokkan hari ini. */
export function garamHarian(rahasia: string, now: number): string {
  const hari = new Date(now).toISOString().slice(0, 10)
  return createHmac('sha256', rahasia).update(`iklan:garam:${hari}`).digest('hex')
}

/** `sha256(ip | userAgent | garamHarian)`. IP mentah tidak pernah disimpan. */
export function hashPengunjung(ip: string, userAgent: string, garam: string): string {
  return sha256(`${ip}|${userAgent}|${garam}`)
}

/** `sha256(type | creativeId | visitorHash | floor(now / 30 menit))`: satu event per jendela. */
export function kunciDedupe(
  jenis: JenisEvent,
  creativeId: number,
  visitorHash: string,
  now: number,
): string {
  return sha256(`${jenis}|${creativeId}|${visitorHash}|${Math.floor(now / JENDELA_DEDUPE_MS)}`)
}

const POLA_BOT =
  /bot|crawl|spider|slurp|scrap|headless|phantom|puppeteer|playwright|selenium|lighthouse|pagespeed|preview|facebookexternalhit|embedly|curl|wget|python|httpclient|axios|node-fetch|go-http|java\/|okhttp|libwww|monitor|uptime/i

/** User-agent kosong atau milik bot/crawler/alat otomatis umum. */
export function pastiBot(userAgent: string | null | undefined): boolean {
  const ua = userAgent?.trim() ?? ''
  return ua.length < 10 || POLA_BOT.test(ua)
}

/**
 * Rate limit jendela geser di memori (satu proses Node, sesuai deploy satu server di TDD §11).
 * `boleh(kunci, now)` mencatat satu event dan mengembalikan false bila melewati batas.
 */
export class PembatasEvent {
  private readonly catatan = new Map<string, number[]>()
  constructor(
    private readonly batas = BATAS_EVENT_PER_MENIT,
    private readonly jendelaMs = 60_000,
    private readonly maksKunci = 50_000,
  ) {}

  boleh(kunci: string, now: number): boolean {
    const awal = now - this.jendelaMs
    const daftar = (this.catatan.get(kunci) ?? []).filter((t) => t > awal)
    if (daftar.length >= this.batas) {
      this.catatan.set(kunci, daftar)
      return false
    }
    daftar.push(now)
    this.catatan.set(kunci, daftar)
    if (this.catatan.size > this.maksKunci) this.bersihkan(now)
    return true
  }

  /** Cek tanpa mencatat: true bila kunci sudah mencapai batas di jendela berjalan. */
  penuh(kunci: string, now: number): boolean {
    const awal = now - this.jendelaMs
    return (this.catatan.get(kunci) ?? []).filter((t) => t > awal).length >= this.batas
  }

  private bersihkan(now: number) {
    const awal = now - this.jendelaMs
    for (const [k, v] of this.catatan) if (!v.some((t) => t > awal)) this.catatan.delete(k)
    // Masih penuh (serangan banyak kunci): buang yang tertua agar memori tetap terbatas.
    while (this.catatan.size > this.maksKunci) {
      const pertama = this.catatan.keys().next().value
      if (pertama === undefined) break
      this.catatan.delete(pertama)
    }
  }
}

/** CTR = klik valid / impresi valid. Impresi 0 → 0 (ditampilkan "—"). */
export function hitungCtr(klik: number, impresi: number): number {
  return impresi > 0 ? klik / impresi : 0
}

/** CTR untuk UI: "—" bila belum ada impresi, selain itu persen 2 desimal gaya Indonesia. */
export function formatCtr(klik: number, impresi: number): string {
  if (impresi <= 0) return '—'
  return `${(hitungCtr(klik, impresi) * 100).toLocaleString('id-ID', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}%`
}
