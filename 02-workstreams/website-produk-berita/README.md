# Workstream: website-produk-berita

- **Dibuat:** 2026-12-07
- **Status:** 🔄 Berjalan (brainstorming)
- **Tujuan:** Website untuk menampilkan produk web, game, dan produk lain, ditambah portal berita.

## Tahapan

| Tahap | Nama | Status |
|-------|------|--------|
| W1 | Brainstorming kebutuhan & tujuan | 🔄 Berjalan |
| W2 | Pilih pendekatan arsitektur | ⏳ Belum |
| W3 | Dokumen desain disetujui | ⏳ Belum |
| W4 | Rencana implementasi | ⏳ Belum |
| W5 | Implementasi | ⏳ Belum |

## Permintaan awal user (2026-12-07)

**Tech stack yang diusulkan user:**
- Frontend: Next.js (App Router) + TypeScript + Tailwind CSS
- 3D: Three.js (WebGPURenderer + fallback WebGLRenderer) + React Three Fiber / Drei + Blender (glTF/GLB + Draco + KTX2)
- Animasi: GSAP (ScrollTrigger) + Lenis
- Backend & CMS: Hono (Bun) + REST / tRPC
- Database: PostgreSQL (pgvector) + Drizzle ORM
- Storage & cache: Cloudflare R2 + Redis / Upstash
- Hosting: Cloudflare Pages / Vercel + Neon / Supabase

**Halaman:**
- Beranda: showcase produk 3D interaktif + highlight berita
- Tentang Kami
- Produk: katalog 3D interaktif + spesifikasi + demo/preview
- Portal Berita: daftar artikel, kategori, pencarian semantik, detail berita
- Kontak Kami
- FAQ & Dukungan

## Audiens & tujuan (jawaban user, 2026-12-07)

| Pengunjung | Yang mereka lakukan di website |
|------------|--------------------------------|
| Remaja pemain game | Mencoba game yang diposting, lalu mencarinya di Play Store dan platform lain |
| Pebisnis startup / UMKM | Melihat bahwa di sini ada jasa pembuatan website yang mereka butuhkan |
| Keduanya (portal berita) | Mengikuti info dunia teknologi & game, serta info diskon pembuatan website |

Kesimpulan sementara: website = etalase studio game + jasa pembuatan web, dengan portal berita
sebagai alasan pengunjung kembali dan saluran promo.

## Catatan brainstorming (belum diputuskan)

- Hono di runtime Bun tidak berjalan di Cloudflare Pages/Workers (runtime-nya berbeda). Pilihannya Hono di Workers, atau Bun di host terpisah.
- "CMS" belum ditentukan: Hono adalah framework API, bukan CMS. Perlu panel admin untuk menulis berita & mengelola produk (bangun sendiri atau pakai CMS jadi).
- Pencarian semantik (pgvector) butuh layanan embedding (biaya per artikel/kueri).
- Beberapa pilihan di stack masih "atau" (REST/tRPC, Pages/Vercel, Neon/Supabase) dan perlu satu keputusan.
- Remaja kebanyakan membuka dari HP; tampilan 3D perlu versi ringan untuk HP spek rendah (usulan AI, belum diputuskan).
- Pertanyaan terbuka: game bisa dimainkan langsung di browser, atau cukup trailer + tautan Play Store?
