# Biinzz Web

Monorepo Bun: `apps/web` (Next.js + Payload CMS, PostgreSQL + pgvector).
Konteks proyek ada di [`../README.md`](../README.md) (workstream website-produk-berita).

## Prasyarat

- [Bun](https://bun.sh) 1.x
- Docker (untuk Postgres lokal dan menjalankan image)

## Menjalankan di lokal

```bash
bun install
cp .env.example apps/web/.env   # isi PAYLOAD_SECRET, PAYOUT_ENCRYPTION_KEY, dan nilai lain
cd apps/web
bun run db:up                   # Postgres + pgvector di port 54329 (docker-compose.dev.yml)
bun run dev                     # http://localhost:3000, panel admin di /admin
```

Pengguna pertama yang dibuat lewat `/admin` otomatis menjadi admin. `PAYOUT_ENCRYPTION_KEY`
dibuat dengan `openssl rand -base64 32`.

## Tes

Dari `apps/web`, dengan Postgres dev menyala:

```bash
bun run test:int                # tes integrasi (database biinzz_test)
bun run test:e2e --workers=1    # tes end-to-end Playwright
bun run lint
```

## Mengganti model 3D showcase

1. Masuk ke `/admin` sebagai **admin**, buka koleksi **Model 3D**, lalu unggah berkas `.glb` dan isi teks alternatif (`alt`).
2. Pilih model itu di global **Beranda** (field `modelShowcase`) untuk hero beranda, atau di field `model3d` pada sebuah **Produk** (hanya admin yang bisa mengisinya).

Batas yang ditegakkan server: hanya format **GLB**, maksimal **15 MB**, dan model **tidak boleh merujuk berkas eksternal** (`images[].uri` / `buffers[].uri` selain `data:`), supaya pengunjung tidak mengambil apa pun dari luar situs.

Perilaku cadangan:

- Tanpa model terpilih, showcase menampilkan bentuk prosedural bawaan.
- Tingkat perangkat: `penuh` (WebGPU), `standar` (WebGL), `ringan` (poster statis, tanpa memuat kode 3D; dipakai saat reduced-motion, Save-Data, atau perangkat berspesifikasi rendah).
- Bila model atau renderer gagal, tampilan kembali ke poster tanpa layar kosong.
- Tingkat `penuh` dan `standar` punya tombol **Jeda animasi 3D** / **Putar animasi 3D**; pilihannya disimpan di `localStorage` (`biinzz-3d-jeda`).

Menyiapkan model dengan [gltf-transform](https://gltf-transform.dev):

```bash
npx @gltf-transform/cli optimize input.glb output.glb --compress draco --texture-compress ktx2
```

`--texture-compress ktx2` membutuhkan `toktx` (KTX-Software) terpasang; tanpanya pakai `--texture-compress webp`. Jaga berkas tetap kecil: **target di bawah 3 MB** agar nyaman di ponsel. Dekoder Draco dan Basis (KTX2) disajikan dari situs sendiri di `/three/draco` dan `/three/basis` (tanpa CDN pihak ketiga).

## Build

```bash
cd apps/web && bun run build                                # build Next.js
docker build -f apps/web/Dockerfile -t biinzz-web:lokal .   # image produksi (dari folder ini)
```

Uji asap image beserta Postgres: lihat komentar di `deploy/docker-compose.smoke.yml`.

## Deploy dan backup

- Panduan deploy lengkap (VPS, Cloudflare, Neon, R2, backup, rollback, restore): [`deploy/RUNBOOK.md`](deploy/RUNBOOK.md)
- Backup dan restore database: `deploy/backup/` (uji: `bash deploy/backup/uji-lokal.sh`)
- CI/CD: `.github/workflows/{ci,image,deploy}-website.yml` di akar repo
