# DESIGN.md — Arahan Visual BiinzzHot

- **Disetujui:** 2026-12-15. User memilih opsi 3, "di tengah-tengah", dengan permintaan "kasih desain warna yang cocok dengan dunia gaming".
- **Dipakai oleh:** task FND-05 dan semua UI berikutnya. Filter kualitasnya adalah aturan antislop (mode _during_).
- **Sumber kebenaran token:** `kode/src/app/(situs)/globals.css`. Kontras token dijaga oleh test `kode/src/lib/kontras-token.test.ts`.

## Design Read

> Dibaca sebagai: portal berita gaming dan teknologi plus etalase jasa, untuk pembaca gamer Indonesia (umur 15–35) dan calon klien jasa. Gayanya editorial terang dengan aksen panas khas game. Dial: **ENERGY 2 / RHYTHM 2 / MOTION 1**.

| Dial   | Nilai | Alasan                                                                                                        |
| ------ | ----- | ------------------------------------------------------------------------------------------------------------- |
| ENERGY | 2     | Harus terasa seru bagi gamer, tetapi tetap tepercaya bagi klien jasa dan nyaman untuk membaca artikel panjang |
| RHYTHM | 2     | Konsisten (berita butuh pola yang mudah dipindai), dengan sesekali pemecah: artikel unggulan dan blok layanan |
| MOTION | 1     | Hanya state hover/press/fokus. Konten berita lebih penting dari animasi, dan pengunjung mobile hemat data     |

## Identitas

- **Nama merek:** nama kerja "BiinzzHot" (keputusan K1). Teks merek diambil dari `site-settings`, jadi tidak di-hardcode.
- **Logo:** belum ada. Sementara memakai wordmark teks "BiinzzHot" dengan font display, dan "Hot" diberi warna aksen. **[LOGO]** menunggu aset dari pemilik (R-23).
- **Motif identitas: "potongan HUD".** Sudut kanan atas tombol utama dipotong diagonal (`.potongan-hud`), seperti panel antarmuka game (HUD). Kartu unggulan memakai penanda segitiga aksen di sudut yang sama (`.sudut-hud`). Motif ini satu-satunya ornamen dan dipakai berulang. Sudut lain tetap tajam (radius 2px). Di judul, aksen hanya untuk satu kata kunci (mis. "gaming"), memakai `aksen-teks`.

## Warna

Maksimal 2 warna inti + 1 aksen (R-29). Warna inti adalah netral hangat (kertas/tinta). Aksennya **Magma**, oranye-merah panas yang mengambil kata "Hot" dari nama merek dan nuansa energi game, sengaja menghindari klise biru-ungu atau neon.

| Token           | Terang    | Gelap     | Dipakai untuk                                 |
| --------------- | --------- | --------- | --------------------------------------------- |
| `latar`         | `#F6F4F0` | `#131117` | Latar halaman (kertas hangat / malam)         |
| `permukaan`     | `#FFFFFF` | `#1D1A22` | Kartu, header, input                          |
| `teks`          | `#17141C` | `#F3EFE8` | Teks utama                                    |
| `teks-redup`    | `#5A5462` | `#ABA4B3` | Meta, keterangan                              |
| `garis`         | `#E2DDD5` | `#2E2A34` | Pemisah dekoratif (bukan batas kontrol)       |
| `garis-kontrol` | `#8A8391` | `#6F6878` | Border input & tombol sekunder (≥3:1)         |
| `aksen`         | `#F2501A` | `#FF6A33` | Isi tombol utama, penanda aktif, potongan HUD |
| `di-aksen`      | `#17141C` | `#17141C` | Teks di atas aksen                            |
| `aksen-teks`    | `#B83A0B` | `#FF8A5C` | Tautan & teks beraksen                        |
| `aksen-lembut`  | `#FFE3D6` | `#3A1D12` | Latar lencana aksen                           |
| `sukses`        | `#1E7A3C` | `#5BD889` | Teks status berhasil                          |
| `bahaya`        | `#B42318` | `#FF8A80` | Teks & border error                           |
| `fokus`         | `#17141C` | `#F3EFE8` | Cincin fokus keyboard                         |

**Kontras terverifikasi** (rumus WCAG 2.x, `contrast-check.py`; dijaga ulang oleh test):

| Pasangan                                | Terang | Gelap |
| --------------------------------------- | ------ | ----- |
| teks / latar                            | 16.58  | 16.36 |
| teks / permukaan                        | 18.21  | 14.98 |
| teks-redup / latar                      | 6.64   | 7.76  |
| teks-redup / permukaan                  | 7.29   | 7.11  |
| di-aksen / aksen                        | 5.15   | 6.38  |
| aksen-teks / latar                      | 5.24   | 8.07  |
| aksen-teks / permukaan                  | 5.76   | 7.39  |
| teks / aksen-lembut                     | 14.92  | 13.43 |
| aksen / latar (non-teks ≥3)             | 3.22   | 6.57  |
| garis-kontrol / permukaan (non-teks ≥3) | 3.66   | 3.21  |
| sukses / permukaan                      | 5.38   | 9.51  |
| bahaya / permukaan                      | 6.57   | 7.52  |

## Tipografi

| Peran                                   | Font                             | Alasan                                                                                                                       |
| --------------------------------------- | -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Display (H1–H3, wordmark, label tombol) | **Chakra Petch** 600/700         | Potongan sudutnya selaras dengan motif HUD dan dunia game. Hanya untuk judul pendek, tidak untuk paragraf                    |
| Teks (body, UI)                         | **Plus Jakarta Sans** (variable) | Typeface karya desainer Indonesia untuk identitas kota Jakarta: relevan bagi audiens lokal dan sangat terbaca di layar kecil |

- Kedua font di-self-host oleh `next/font` saat build, jadi tidak ada request ke Google saat runtime.
- Skala ukuran: 14 / 16 (body) / 18 / 20 / 24 / 32 / 40–56 (H1, fluid).
- Tidak ada heading uppercase dengan tracking lebar (R-06).

## Komponen & aturan

- **Tombol:**
  - utama = isi aksen + teks gelap + potongan HUD;
  - sekunder = border `garis-kontrol`;
  - hantu = hanya teks.
  - Tinggi minimal 44px (R-03). Tanpa panah dekoratif (R-08).
- **Radius:** 2px di semua elemen. Lingkaran hanya untuk avatar (belum ada).
- **Bayangan:** tidak dipakai sebagai default. Hierarki dibangun dari warna permukaan dan garis (R-12).
- **Fokus:**
  - cincin 2px warna `fokus`;
  - di elemen berpotongan HUD, cincinnya _inset_, karena `clip-path` memotong outline luar;
  - di atas isi aksen, cincinnya memakai `di-aksen`, karena `fokus` terang di atas aksen gelap gagal 3:1 (ditangkap test token).
- **Lencana:** hanya untuk status atau label nyata, misalnya "Segera hadir", "Bersponsor", status artikel (R-09).
- **Tema:** mengikuti preferensi sistem, dengan toggle terang/gelap yang disimpan di perangkat. Kedua mode wajib lolos semua cek (R-34).
- **Gerak:** transisi warna 120ms pada hover/press; dimatikan di `prefers-reduced-motion`.
