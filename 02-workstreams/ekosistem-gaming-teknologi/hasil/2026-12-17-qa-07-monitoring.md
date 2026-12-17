# QA-07 — Error monitoring & alert uptime (W5)

- Tanggal: 2026-12-17
- Lingkup: backlog QA-07 (P1): "Error produksi terlihat dalam ≤ 5 menit".
- Status: **selesai di sisi kode**. Aktif setelah pemilik mengisi `ALERT_WEBHOOK_URL` dan memasang pemantau uptime (RUNBOOK §8).

## Keputusan

| Pilihan | Dipakai? | Alasan |
|---|---|---|
| Sentry (SDK `@sentry/nextjs`) | Tidak | Butuh akun, DSN, dan dependensi besar yang ikut ke bundle; backlog menyebutnya opsional. |
| Alert webhook chat dari logger | **Ya** | Tanpa dependensi baru (`fetch` bawaan). Satu URL webhook Slack/Discord/Mattermost/Google Chat. Error sampai ke kanal dalam hitungan detik. |
| Pemantau uptime dari luar ke `/api/sehat` | **Ya** (dipasang pemilik) | Alert dari aplikasi tidak bisa melapor bila server mati total. Layanan gratis (UptimeRobot, Better Stack, Uptime Kuma). |

## Yang dibuat

- `src/lib/alert.ts`:
  - `kirimAlert` mengirim POST JSON `{text, content}` ke `ALERT_WEBHOOK_URL`;
  - pembatas: error yang sama sekali per 5 menit, total 20 per jam, dan alert berikutnya mencatat jumlah yang ditahan;
  - batas waktu kirim 5 detik; tidak pernah melempar error.
- `src/lib/logger.ts`: opsi `saatError`, dipanggil untuk setiap log level error dengan konteks yang **sudah disensor**. Logger bawaan memakainya untuk `kirimAlert`, jadi semua `logger.error` yang ada (13 titik: health check, job, revalidasi, endpoint) otomatis ikut.
- `src/instrumentation.ts`: `onRequestError` (API Next.js) mencatat error render, route, dan server action yang tidak tertangani sebagai log error, lengkap dengan digest, method, path tanpa query, dan rute.
- `src/lib/env.ts`: `ALERT_WEBHOOK_URL` opsional, wajib https (http hanya localhost untuk uji).
- RUNBOOK §8, `deploy/env.app.example`, `.env.example`.

## Verifikasi

- Unit: 10 test alert (pembatas, kunci deduplikasi, format dan pemotongan, kirim/tanpa URL, webhook gagal/404 tidak melempar, nama situs), 1 test logger (`saatError` hanya untuk error, tersensor, ikut di child), 2 test env.
- Uji nyata (build production, penerima webhook lokal, DB dibuat tidak terjangkau):
  - `/api/sehat` dipanggil 3× → 503 tiga kali, **1** alert "health check gagal" berisi `ECONNREFUSED`;
  - `/cari?q=rahasia@contoh.id` → 500 → alert "request gagal" dengan `path: "/cari"`, `routeType: "render"`, digest. Email di query **tidak** ikut (0 kemunculan di isi alert).
- Ditemukan dan diperbaiki saat uji:
  1. Nama situs di judul alert terbaca dari nilai saat build (`localhost:3100`), bukan runtime. Penyebabnya, Next.js mengganti `process.env.NEXT_PUBLIC_*` yang ditulis langsung, termasuk lewat konstanta. Kini `process.env` diteruskan utuh ke fungsi (pola `getEnv`). Setelah build ulang, judul alert memakai host runtime (`staging.contoh.id`).
  2. Validasi env: nilai yang bukan URL memicu error mentah `Invalid URL`, karena `refine` tetap jalan setelah cek URL gagal. Diperbaiki dengan `abort: true`.
- Regresi: tsc, eslint, prettier; vitest 554; E2E production 110 (109 lulus + 1 flaky `kampanye.e2e` yang lulus saat retry; diulang 8× tanpa retry, 8/8 lulus. Tes itu tidak melewati jalur alert karena `ALERT_WEBHOOK_URL` tidak diisi di E2E).

## Catatan

- Payload menangani error API-nya sendiri (respons 4xx/5xx), jadi error itu tidak lewat `onRequestError`. Error Payload tercatat di log pino-nya, dan yang paling berdampak (DB mati) tetap tertangkap lewat health check dan pemantau uptime.
- Payload adapter postgres membuat database baru otomatis bila nama DB di `DATABASE_URL` belum ada. Salah ketik nama DB di env tidak membuat situs mati: situs jalan di DB kosong. Gejala dan cara ceknya dicatat di RUNBOOK §3.
