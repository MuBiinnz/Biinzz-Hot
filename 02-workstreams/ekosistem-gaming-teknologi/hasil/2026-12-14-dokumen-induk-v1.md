# Dokumen Induk v1.0: Gaming & Technology Digital Ecosystem

> **Sumber:** PDF `PRD_TDD_Master_Development_Prompt_Roadmap_Testing.pdf` (23 halaman). PDF ini diberikan user pada 2026-12-14 sebagai desain website.
> **Status dokumen asli:** Draft kerja v1.0, tertanggal 14 Desember 2026. Dokumen ini menjadi baseline untuk audit proyek dan persetujuan desain teknis.
> **Isi file ini:** salinan setia isi PDF dalam bentuk Markdown, diringkas per butir tanpa mengubah makna. Bila ada perbedaan, PDF asli yang berlaku.

**Prinsip penting:** lakukan audit pada repository yang sudah ada sebelum mengubah kode. Pertahankan keputusan teknis yang masih layak. Jangan membangun ulang tanpa alasan yang terukur.

## Panduan penggunaan

| Bagian | Fungsi |
|---|---|
| PRD | Apa yang dibuat, untuk siapa, dan kriteria keberhasilannya |
| TDD | Arsitektur, data, API, keamanan, infrastruktur |
| Master Development Prompt | Instruksi siap salin untuk AI developer |
| Roadmap | Fase dan milestone |
| Workflow | Aturan kerja harian, Git, review, Definition of Done |
| Testing Plan | Verifikasi kualitas, keamanan, dan kesiapan rilis |

## Asumsi baseline

- Produk ini menggabungkan portal berita gaming/teknologi dengan perusahaan jasa pengembangan teknologi.
- Pasar awal Indonesia. Bahasa antarmuka dan konten: Bahasa Indonesia.
- Dikembangkan oleh satu pemilik proyek, sekitar **2–3 jam per hari**. Penulis bisa ditambahkan bertahap.
- Next.js, TypeScript, Tailwind CSS, PostgreSQL, dan Prisma adalah stack **preferensi**, bukan kewajiban. Repository yang ada harus diaudit lebih dulu.
- Iklan di versi awal dikelola admin secara manual. Self-service advertiser dan payment gateway **bukan** syarat MVP.

---

## Bagian 1 — PRD

### 1.1 Ringkasan
Nama kerja produk: *Gaming & Technology Digital Ecosystem*. Nama merek final belum ditetapkan.

Produk punya empat pilar:
- **(A)** profil perusahaan & layanan teknologi;
- **(B)** portal berita gaming & teknologi;
- **(C)** platform penulis/kontributor;
- **(D)** sistem iklan & monetisasi.

Keempatnya memakai satu fondasi akun, hak akses, konten, analitik, dan administrasi.

### 1.2 Masalah & peluang
- Pembaca butuh sumber gaming/teknologi yang terstruktur, relevan, dan tepercaya.
- Penulis butuh alur pengiriman artikel dan status editorial yang transparan.
- Pengelola butuh sistem terpusat untuk konten, pengguna, iklan, dan laporan.
- Bisnis butuh kanal untuk portofolio dan penawaran jasa website/aplikasi.

### 1.3 Tujuan
- Merek media yang konsisten dan dipercaya.
- Pembaca organik yang kembali berkunjung.
- Prospek dan pendapatan dari jasa teknologi.
- Sistem editorial untuk kontributor eksternal.
- Monetisasi iklan langsung yang transparan.

### 1.4 Target pengguna
| Segmen | Kebutuhan | Nilai |
|---|---|---|
| Pengunjung/pembaca | Berita, ulasan, panduan, rekomendasi | Konten terstruktur, pencarian, kategori, mobile |
| Pembaca terdaftar | Menyimpan & berinteraksi | Bookmark, komentar, suka, profil, notifikasi |
| Kontributor | Menulis & mengirim artikel | Dashboard, editor, status editorial, statistik |
| Editor/admin | Kualitas & publikasi | Review, revisi, moderasi, penjadwalan, analitik |
| Pengiklan | Promosi terukur | Permintaan kampanye, materi, periode, laporan |
| Calon klien jasa | Menilai & menghubungi | Layanan, portofolio, formulir kontak |

### 1.5 Empat pilar

**Pilar A — Company Profile & Technology Services**
- Beranda: identitas merek, ringkasan layanan, konten unggulan, ajakan bertindak.
- Halaman Tentang Kami, Layanan, Portofolio, Kontak, dan Advertise With Us.
- Daftar layanan: company profile, portal berita, e-commerce, landing page, web app, mobile app, maintenance, solusi khusus.
- Formulir permintaan proyek: input divalidasi, lead disimpan aman, admin diberi notifikasi.
- Portofolio dikelola admin: judul, deskripsi, kategori, gambar, tautan.

**Pilar B — Gaming & Technology News Portal**
- Kategori: Gaming News, Mobile Gaming, PC & Console, Roblox, Game Reviews, Game Releases, Technology, Applications, AI & Innovation, Tips & Guides.
- Halaman: daftar, detail, kategori, tag, pencarian, artikel terkait, konten populer.
- Data artikel: title, slug, excerpt, featured image, body, author, category, tags, status, created/updated/published date, reading time, SEO title/description, canonical (opsional), dan sumber/referensi.
- Editor konten: draft, simpan, pratinjau, kirim, revisi, setujui, jadwalkan, publikasi, arsip.
- Sumber wajib diperiksa. Konten berbayar/sponsor wajib diberi label dan tidak boleh menyamar sebagai berita.

**Pilar C — Writer & Contributor Platform**
- Registrasi/login dan profil penulis sesuai kebijakan akses.
- Dashboard berisi artikel sendiri, draft, status review, artikel terbit, statistik ringkas, aktivitas, dan notifikasi.
- Editor artikel dengan autosave atau simpan berkala, validasi, preview, dan submit untuk review.
- Kontributor hanya bisa melihat dan mengubah artikel miliknya. Ia tidak bisa menerbitkan langsung, kecuali diberi hak khusus.
- Editor memberi catatan revisi dan mengubah status sesuai workflow.

**Pilar D — Advertising & Monetization System**
- Admin membuat pengiklan, kampanye, materi kreatif, slot, periode tayang, dan status persetujuan.
- Format: banner, sidebar, in-article, sponsored article (berlabel), featured game/app.
- Status kampanye: Draft, Submitted, Under Review, Awaiting Payment, Scheduled, Active, Paused, Completed, Rejected, Cancelled.
- Alur: inquiry → review pengiklan/materi → kesepakatan harga/periode → pencatatan pembayaran → penjadwalan → tayang → pelaporan → selesai.
- Dashboard menampilkan impresi, klik, CTR, periode, dan status. Definisi metrik dan keterbatasannya harus dijelaskan.
- Hanya materi yang **disetujui dan berada dalam periode aktif** yang boleh tampil.

### 1.6 Peran & hak akses
| Peran | Hak utama | Batasan |
|---|---|---|
| Super Admin | Semua konfigurasi, pengguna, role, audit, konten, iklan | Tindakan sensitif wajib tercatat |
| Administrator | Operasional situs, pengguna, kategori, iklan, pengaturan yang diizinkan | Tidak boleh mengubah hak Super Admin tanpa izin |
| Editor | Review, revisi, jadwal, publikasi, moderasi | Tidak otomatis punya akses konfigurasi sensitif |
| Contributor | Profil & artikel sendiri | Tidak bisa mengakses artikel privat orang lain |
| Registered Reader | Profil, bookmark, like, komentar | Tidak bisa mengakses panel editorial |
| Advertiser | Kirim permintaan, lihat kampanye sendiri (bila portal ada) | Data pengiklan lain terisolasi |
| Visitor | Baca halaman publik, kirim formulir publik | Tidak ada akses dashboard privat |

RBAC wajib diperiksa di server/API, bukan sekadar menyembunyikan tombol di antarmuka. Prinsip least privilege berlaku.

### 1.7 Alur editorial
**Draft → Submitted → In Review → (Revision Requested → Submitted) → Approved → Scheduled/Published → Archived**

- Editor boleh menolak artikel, dengan alasan yang tercatat.
- Setiap perubahan status menyimpan aktor, waktu, dan catatan.
- Hanya peran berwenang yang boleh menyetujui atau menerbitkan.

### 1.8 Fitur lintas platform
- Autentikasi, manajemen akun, reset kredensial, verifikasi, sesi aman.
- Pencarian, kategori, tag, komentar dengan moderasi, like, bookmark, notifikasi.
- SEO teknis: metadata, canonical, sitemap.xml, robots.txt, Open Graph, structured data.
- Analitik dasar konten, pengguna, dan iklan. Hindari data yang tidak perlu.
- Responsif, aksesibel lewat keyboard, kontras memadai, state loading/error/empty.
- Halaman kebijakan privasi, syarat penggunaan, kebijakan editorial, kebijakan iklan.

### 1.9 Kebutuhan nonfungsional
| Area | Minimum |
|---|---|
| Keamanan | Validasi server, sanitasi konten, CSRF sesuai arsitektur, rate limiting, secure headers, secret di environment |
| Privasi | Minimisasi data, tujuan jelas, retensi wajar, kontrol akses, mekanisme penghapusan |
| Kinerja | Optimasi gambar, caching terukur, pagination, query efisien, pantau Core Web Vitals |
| Reliabilitas | Backup DB, prosedur restore, logging error, health checks |
| Skalabilitas | Modular, domain terpisah logis, indeks DB, bisa menambah worker/queue |
| Aksesibilitas | HTML semantik, label input, keyboard, alt text, error terbaca |
| Kompatibilitas | Browser modern, mobile/tablet/desktop |

### 1.10 MVP

**Wajib**
- Website publik: beranda, profil, layanan, portofolio, kontak, berita, kategori, detail artikel, pencarian, SEO dasar.
- Autentikasi dan role inti (admin, editor, contributor). Akun pembaca menyusul bila fitur interaksi diluncurkan.
- Dashboard penulis dan editor artikel dengan alur draft/submit/review/revisi/approve/publish.
- Panel admin dasar: konten, kategori, pengguna, konfigurasi situs.
- Advertising Manager internal: pengiklan, kampanye, materi, slot, jadwal, approval, pencatatan pembayaran manual, metrik dasar.
- Dokumentasi, backup, logging, kebijakan privasi, pengujian rilis.

**Di luar cakupan MVP**
- Aplikasi native.
- Ad exchange atau RTB.
- Rekomendasi AI lanjutan.
- Billing otomatis penuh, invoice pajak otomatis, payment gateway sebelum kebutuhannya tervalidasi.
- Langganan berlapis, multi-bahasa, ekspansi internasional.

### 1.11 Indikator keberhasilan
| Domain | Metrik |
|---|---|
| Media | Artikel terbit, organic sessions, pageviews, returning visitors, engagement |
| Editorial | Kontributor aktif, submission, rasio terbit, waktu review |
| Iklan | Kampanye aktif, impresi & klik valid, CTR, pendapatan, perpanjangan |
| Jasa teknologi | Lead, lead berkualitas, proposal, proyek dimenangkan, kepuasan klien |
| Teknis | Error rate, uptime, Core Web Vitals, waktu respons, insiden keamanan |

### 1.12 Kriteria penerimaan produk
- Halaman publik bisa dibuka tanpa login dan tampil baik di ukuran layar umum.
- Artikel bisa melewati alur editorial lengkap dengan izin peran yang benar.
- Kontributor hanya mengelola miliknya. Editor dan admin mengelola sesuai izin.
- Artikel yang disetujui bisa dipublikasikan dengan metadata SEO yang benar.
- Hanya iklan yang approved, active, dan sedang dalam jadwal yang tampil, di slot yang sesuai.
- Impresi dan klik dicatat dengan validasi dasar, deduplikasi, dan filter trafik tidak wajar.
- Pengiklan hanya melihat kampanyenya sendiri, bila portal pengiklan aktif.
- Tidak ada bug critical/high saat rilis. Backup dan restore sudah diuji.

---

## Bagian 2 — TDD

### 2.1 Prinsip desain
- Audit dulu, baru desain.
- Pakai arsitektur paling sederhana yang cukup. Tanpa microservices di awal.
- Bentuknya **modular monolith** dengan domain yang jelas.
- Otorisasi server-side menjadi sumber kebenaran untuk semua operasi privat.
- Konten editorial dipisah dari data kampanye, tetapi fondasi akun dan audit sama.
- Setiap keputusan teknis penting dicatat: alasan, alternatif, dampak.

### 2.2 Stack yang disarankan
| Lapisan | Baseline | Catatan |
|---|---|---|
| Frontend & routing | Next.js + React + TypeScript | App Router bila sudah dipakai; jangan migrasi tanpa alasan |
| Styling | Tailwind CSS | Komponen reusable, token konsisten |
| Database | PostgreSQL | Relasi editorial, pengguna, kampanye, audit |
| ORM | Prisma | Migrasi terkontrol, schema sebagai kontrak data |
| Auth | Auth.js atau solusi teruji | Evaluasi session strategy, adapter, keamanan |
| File/media | Object storage kompatibel S3 | Metadata di DB, file di storage; validasi tipe & ukuran |
| Hosting | Platform Next.js + managed PostgreSQL | Pisahkan dev, staging, production |
| Testing | Vitest/Jest, Playwright, testing-library | — |
| Observability | Structured logs + error monitoring | Jangan log password, token, atau data pribadi berlebihan |

### 2.3 Arsitektur
**Browser → Next.js UI / Server Components → Server Actions atau API routes → Domain services → Prisma → PostgreSQL.**

Pendukungnya object storage, email provider, analytics/event pipeline sederhana, dan error monitoring. Di MVP boleh memakai provider eksternal.

### 2.4 Batas modul
| Modul | Tanggung jawab | Entitas |
|---|---|---|
| Identity & Access | Akun, sesi, role, permission | User, Role, Session, Account |
| Editorial | Artikel, kategori, tag, review, publikasi | Article, Category, Tag, ArticleRevision, EditorialReview |
| Contributor | Profil penulis, submission, statistik | ContributorProfile, kepemilikan Article |
| Reader engagement | Komentar, bookmark, like | Comment, Bookmark, ArticleLike |
| Advertising | Advertiser, campaign, creative, placement, delivery | Advertiser, Campaign, AdCreative, AdSlot, AdEvent |
| Company site | Layanan, portofolio, lead | Service, PortfolioItem, ContactLead |
| Platform | Pengaturan, notifikasi, audit, media | SiteSetting, Notification, AuditLog, MediaAsset |

### 2.5 Entitas inti (konseptual; final setelah audit)
| Entitas | Field penting | Aturan |
|---|---|---|
| User | id, name, email, password/auth provider, status, createdAt | Email unik; kredensial tidak pernah plaintext |
| Role / UserRole | role name, userId, roleId | Many-to-many bila multi-role |
| Article | id, title, slug, excerpt, body, authorId, categoryId, status, publishedAt, SEO fields | Slug unik; authorId wajib; status tervalidasi |
| Category / Tag | id, name, slug; ArticleTag join | Slug unik; tag many-to-many |
| ArticleRevision | articleId, revisionNo, snapshot, editorId, createdAt | Riwayat perubahan penting |
| EditorialReview | articleId, reviewerId, decision, notes, createdAt | Keputusan & aktor wajib |
| Comment | articleId, userId/guest, body, status | Moderasi, rate limit, sanitasi |
| Bookmark / ArticleLike | userId, articleId, createdAt | Unik per pasangan user/article |
| Advertiser | id, companyName, contactName, email, status | Akses terbatas; kontak diminimalkan |
| Campaign | advertiserId, name, objective, startAt, endAt, status, agreedPrice | Tanggal valid; transisi status tervalidasi |
| AdCreative | campaignId, mediaAssetId, destinationUrl, altText, approvalStatus | Validasi URL, materi, label, keamanan file |
| AdSlot | key, placement, dimensions/spec, enabled | Key unik; dikontrol admin |
| AdEvent | campaignId, creativeId, eventType, occurredAt, dedupeKey, metadata terbatas | Dedupe & filter event mencurigakan |
| ContactLead | name, email, serviceInterest, message, status, createdAt | Rate limit; retensi sesuai kebijakan |
| AuditLog | actorId, action, entityType, entityId, timestamp, metadata aman | Append-only secara logis; tanpa rahasia |

### 2.6 Relasi
- User 1—N Article
- Article N—1 Category
- Article N—N Tag
- Article 1—N ArticleRevision
- Article 1—N EditorialReview
- Advertiser 1—N Campaign
- Campaign 1—N AdCreative
- AdCreative N—1 MediaAsset
- AdSlot 1—N event

ERD visual dibuat di TDD final, dengan FK, cascade, unique, dan indeks yang eksplisit.

### 2.7 Operasi server
| Domain | Operasi | Proteksi |
|---|---|---|
| Auth | sign-in/out, session, profile | Validasi sesi, rate limit, CSRF |
| Articles | list, detail, create, update, submit, approve, request revision, publish | RBAC + ownership + validasi input |
| Categories/Tags | CRUD | Admin/editor |
| Comments | create, list, moderate, hide | Rate limit, sanitasi, moderasi |
| Advertising | advertiser/campaign, approve, schedule, pause, report | Admin; scope check bila portal pengiklan aktif |
| Ad delivery | eligible creative, catat impresi/klik | Hanya approved/active; dedupe; validasi URL |
| Leads | submit, update status | Validasi, rate limit, anti-spam |

- Pilih server actions **atau** API routes secara konsisten.
- Semua input divalidasi di server dengan schema.
- Response tidak boleh membocorkan detail internal.

### 2.8 Aturan transisi

**Artikel**
- Draft → Submitted: hanya pemilik atau editor berwenang.
- Submitted → In Review: editor.
- In Review → Revision Requested / Approved / Rejected: editor.
- Revision Requested → Submitted: setelah penulis merevisi.
- Approved → Scheduled/Published, lalu Published → Archived: role berwenang.
- Setiap transisi memeriksa role dan status sebelumnya, lalu mencatat audit.

**Kampanye**
- Alur: Draft → Submitted → Under Review → Awaiting Payment → Scheduled → Active → Completed.
- Admin bisa Rejected/Paused/Cancelled, dengan alasan tercatat.
- Iklan tayang hanya bila semua syarat ini terpenuhi: campaign approved dan Active, tanggal sekarang dalam rentang, creative approved, slot aktif, materi lolos validasi.

### 2.9 Keamanan & privasi
- RBAC dan ownership di setiap operasi server.
- Hash password memakai algoritma yang direkomendasikan; jangan membuat kriptografi sendiri.
- Upload: validasi MIME dan ukuran, nama acak, ekstensi dibatasi, scan bila ada.
- Sanitasi HTML untuk cegah XSS, output encoding, CSP bertahap.
- Rate limit pada login, komentar, formulir, dan pencatatan event.
- Secret hanya di environment/secret manager; rotasi bila terpapar.
- HTTPS, secure cookies, secure headers, least privilege di DB.
- Minimisasi data pribadi dan kebijakan privasi yang jelas.
- Iklan tidak boleh menyesatkan, eksploitatif, atau melacak secara invasif, dan materinya harus sesuai usia.

### 2.10 SEO, kinerja, aksesibilitas
- Slug stabil, metadata unik, canonical, sitemap, robots, Open Graph, structured data.
- Gambar dengan format modern dan ukuran responsif, lazy load, tanpa layout shift.
- Pagination atau cursor untuk daftar besar; indeks pada kolom filter/sort.
- Cache konten publik yang aman, dan invalidasi saat status atau isi berubah.
- Heading berurutan, label, alt text, fokus keyboard, pesan error jelas.

### 2.11 Infrastruktur & deployment
- Environment terpisah: local, staging, production. Variabel didokumentasikan di `.env.example` tanpa secret.
- Migrasi dijalankan terkontrol, dengan backup sebelum perubahan berisiko.
- CI minimal: lint, typecheck, unit test, build, plus E2E smoke untuk alur utama.
- Deploy punya rencana rollback, monitoring, dan verifikasi pascarilis.
- Backup **dan restore** diuji.

### 2.12 Struktur folder referensi
```text
src/
  app/
    (public)/   — halaman publik, berita, kategori, layanan, portofolio
    (auth)/     — sign-in, sign-up, reset
    writer/     — dashboard kontributor & artikel
    admin/      — editorial, users, advertising, settings
    advertiser/ — dashboard kampanye (fase lanjutan)
    api/        — endpoint bila perlu
  components/   — layout, news, forms, advertising, dashboard, ui
  features/     — editorial, advertising, identity, leads
  lib/          — auth, db, validation, permissions, storage, analytics
  server/       — service layer & operasi server-only
  types/
prisma/         — schema & migrations
tests/          — unit, integration, e2e
public/
```
Struktur ini hanya referensi. Pertahankan pola repository yang sudah konsisten.

---

## Bagian 3 — Master Development Prompt (inti)

Peran AI: Senior Product Architect, Full-Stack Engineer, Database Designer, Security Engineer, QA Engineer, Technical PM.

**Aturan wajib**

*Audit dan perubahan:*
- Mulai dengan audit; jangan langsung menulis kode.
- Jangan mengarang kondisi proyek.
- Jangan menghapus atau menimpa file tanpa menjelaskan dampak dan meminta persetujuan.
- Jangan membuat ulang proyek dari nol tanpa alasan kuat dan tanpa persetujuan.
- Jangan membuat fitur di luar fase aktif.
- Jangan menambah dependency tanpa menjelaskan alasan, alternatif, risiko, dan manfaat.
- Setiap perubahan harus bisa diuji dan dijelaskan.

*Keamanan:*
- RBAC dan ownership di server.
- Validasi input, sanitasi konten, lindungi secret, minimalkan data pribadi.

*Keputusan dan ritme:*
- Keputusan bisnis yang belum ditetapkan ditulis sebagai asumsi atau pertanyaan, tidak ditetapkan diam-diam.
- Satu milestone kecil dalam satu waktu; **tunggu persetujuan** sebelum fase besar berikutnya.

**Tahapan kerja**
1. **Audit.** Periksa struktur & route, package & scripts, konfigurasi TS/lint/styling/build, DB/schema/migrasi/ORM, auth/session/role, halaman/komponen/form/API, upload/analytics/SEO/deploy/env, serta test & dokumentasi. Hasilnya: kondisi aktual, yang sudah sesuai PRD, gap, risiko, file yang dipertahankan, dan pertanyaan untuk pemilik produk. **Tanpa mengubah kode.**
2. **Desain teknis (TDD rinci).** Arsitektur modular, ERD/schema, auth & RBAC & ownership, route/API/validasi, workflow artikel & kampanye, storage/analytics/logging/notifikasi, threat review, SEO/performa/aksesibilitas, env/CI/deploy/backup/rollback, struktur folder aktual, dan asumsi yang ditandai.
3. **Roadmap.** Epic/feature/task, dependency, P0/P1/P2, estimasi relatif, acceptance criteria, MVP vs ditunda, milestone yang bisa diuji.
4. **Implementasi bertahap.** Per task:
   - jelaskan tujuan, file yang disentuh, dan dampaknya;
   - kerjakan hanya scope task itu;
   - jalankan lint, typecheck, test, build, dan perbaiki error;
   - laporkan hasilnya;
   - berhenti untuk persetujuan sebelum milestone besar.

**Urutan implementasi**
- A. Foundation
- B. Public website
- C. Identity & roles
- D. Editorial
- E. Contributor dashboard
- F. Reader engagement (jika disetujui)
- G. Advertising MVP
- H. Hardening

**Definition of Done (prompt)**
- Acceptance criteria terpenuhi.
- Tidak ada lint/type error baru, dan test relevan lulus.
- State loading, empty, success, dan error tersedia.
- Permission diuji untuk akses yang diizinkan dan yang ditolak.
- Tidak ada secret di log.
- Dokumentasi diperbarui, dan perubahan siap direview.

**Format laporan per task**
1. Tujuan
2. Temuan/keputusan
3. File diubah
4. Perubahan DB/API/UI
5. Test & hasil
6. Risiko tersisa
7. Satu langkah berikutnya

---

## Bagian 4 — Roadmap

| Fase | Fokus | Exit criteria |
|---|---|---|
| 0. Discovery & audit | Audit repo, validasi PRD, keputusan produk | Audit report, daftar gap, TDD disetujui, backlog prioritas |
| 1. Foundation | Setup, design system, DB, fondasi auth, logging | Build stabil, schema awal, environment, layout responsif |
| 2. Public MVP | Company profile, layanan, portofolio, berita, kategori, detail, search, SEO | Pengunjung menemukan layanan & membaca berita |
| 3. Editorial MVP | Role, dashboard writer, editor, workflow, preview, publish | Artikel ditulis, direview, diterbitkan dengan aman |
| 4. Advertising MVP | Advertiser, campaign, creative, slot, approval, jadwal, pembayaran manual, laporan | Admin mengelola kampanye & mengukur metrik dasar |
| 5. Quality & launch | Security, performance, a11y, backup, monitoring, legal | Release checklist lulus; backup/restore teruji; launch |
| 6. Growth | Kontributor, newsletter, portal pengiklan, analitik lanjut | Berdasarkan data & kebutuhan nyata |

**Prioritas:**
- **P0 (launch blocker):** auth, role checks, artikel publik, workflow editorial, backup, privasi dasar.
- **P1 (penting):** search, statistik kontributor, laporan iklan, moderasi, notifikasi.
- **P2 (nanti):** self-service advertiser, personalisasi, mobile app, analitik lanjut.

**Milestone**
- **M0 — Audit:**
  - inventaris repo, jalankan aplikasi tanpa mengubah kode;
  - catat versi, route, schema, auth, dan test;
  - tentukan reuse vs refactor;
  - tetapkan keputusan minimum: nama merek sementara, perlu akun pembaca atau tidak, kebijakan kontributor, alur pengiklan manual;
  - setujui TDD dan backlog.
- **M1 — Foundation:**
  - rapikan env, scripts, lint, typecheck, build;
  - koneksi DB, Prisma schema awal, migrasi, seed non-produksi;
  - layout, navigasi, tipografi, warna, komponen form/button/card;
  - error handling, structured logging, pola validasi.
- **M2 — Public website:**
  - homepage dan halaman perusahaan;
  - layanan, portofolio, kontak, form lead;
  - listing berita, kategori, detail, tag, search, pagination;
  - SEO teknis dan optimasi gambar.
- **M3 — Identity & editorial:**
  - login/session dan role;
  - permission dan ownership di server;
  - article CRUD sampai archive;
  - dashboard contributor/editor dan audit trail.
- **M4 — Advertising MVP:**
  - advertiser dan campaign CRUD;
  - upload dan validasi creative, slot, periode, approval;
  - pembayaran manual, tanpa data kartu;
  - delivery eligibility dan event yang dideduplikasi;
  - laporan impresi, klik, CTR.
- **M5 — Hardening & launch:**
  - seluruh test, security, responsive, a11y;
  - uji backup dan restore, dokumentasikan rollback;
  - legal pages, privasi, metadata, sitemap, robots, broken links;
  - staging acceptance dan rilis bertahap.

**Ritme harian (contoh):**
- 60–75 menit development untuk satu task kecil;
- 20–30 menit testing, review, dokumentasi, commit;
- 20–30 menit konten atau riset audiens;
- 15–25 menit operasional bisnis;
- sisanya buffer.

Kalau waktu kurang, kurangi jumlah task, jangan hilangkan testing dan backup.

---

## Bagian 5 — Workflow & operasional

**Siklus per task**
1. Pilih task yang dependency-nya sudah terpenuhi.
2. Tulis tujuan, scope, acceptance criteria, dan risiko.
3. Buat branch.
4. Buat perubahan terkecil yang menyelesaikan task.
5. Jalankan lint, typecheck, test, build.
6. Review diff: perubahan tak sengaja, secret, permission, query.
7. Perbarui dokumentasi dan catatan keputusan.
8. Commit, lalu merge setelah lulus.
9. Verifikasi di staging.

**Aturan Git**
- `main` selalu bisa dibangun.
- Nama branch seperti `feature/editorial-workflow` atau `fix/article-permission`.
- Jangan commit `.env`, secret, dump, atau file sementara.
- Commit kecil dan fokus.
- Migrasi harus bisa ditinjau; jangan mengedit DB produksi secara manual.

**Definition of Ready:** tujuan terkait PRD, acceptance criteria bisa diuji, dependency tersedia, desain cukup jelas (ketidakpastian ditandai), risiko privasi/keamanan sudah dipertimbangkan.

**Definition of Done:**
- Acceptance criteria terpenuhi dan bisa didemonstrasikan.
- Lint, typecheck, dan test lulus.
- Tidak ada akses lintas pengguna yang tidak sah.
- State loading, empty, success, dan error tersedia.
- Tidak ada secret, dan validasi/sanitasi diterapkan.
- Dokumentasi, migrasi, dan `.env.example` diperbarui.
- Perubahan sudah direview dan bisa di-rollback.

**Risiko & mitigasi**
| Risiko | Mitigasi |
|---|---|
| Scope terlalu besar | Kunci MVP, P0 dulu |
| Solo developer overload | Task kecil, buffer, otomasi |
| Akses role keliru | RBAC server-side, ownership test, audit log |
| Konten/iklan bermasalah | Review editorial, label sponsor, moderasi |
| Data hilang | Backup terjadwal, restore drill, review migrasi |
| Ketergantungan provider | Dokumentasi, ekspor data, rencana migrasi |

**Operasional editorial & bisnis**
- Pedoman editorial: akurasi, atribusi, koreksi, konflik kepentingan, label sponsor.
- Kalender editorial yang realistis.
- Jasa teknologi menjadi sumber pendapatan awal, dengan portofolio nyata.
- Iklan langsung baru dijual setelah audiens dan media kit jujur tersedia.

---

## Bagian 6 — Testing plan & release checklist

**Lapisan test**

| Lapisan | Contoh |
|---|---|
| Static | Lint, TS, format, dependency audit |
| Unit | Transisi status, permission, CTR |
| Integration | Create article, submit review, campaign eligibility |
| E2E | Contributor submit → editor approve → artikel publik |
| Security | IDOR, XSS, auth bypass, upload, rate limit |
| Performance | Page load, pagination, gambar |
| Accessibility | Keyboard, label, kontras, fokus, semantik |
| Manual acceptance | Owner/editor review di staging |

**Skenario wajib**

**A. Public website**
- Semua halaman publik terbuka.
- Pencarian menampilkan hasil relevan, empty state, dan pagination yang benar.
- Slug salah menghasilkan 404, dan draft tidak bisa diakses publik.
- Metadata, canonical, Open Graph, sitemap, dan robots benar.

**B. Auth & authorization**
- Login benar berhasil. Kredensial salah ditolak tanpa membocorkan apakah akun terdaftar.
- Sesi berakhir sesuai kebijakan, dan logout mengakhiri sesi.
- Visitor tidak bisa membuka dashboard.
- Contributor A tidak bisa membaca, mengubah, atau menghapus artikel privat milik B, termasuk lewat ID/URL.
- Role tanpa izin ditolak di server.

**C. Editorial**
- Contributor bisa membuat draft, mengedit, preview, dan submit.
- Artikel tidak bisa terbit tanpa approval.
- Revision Requested mengembalikan artikel ke pemiliknya.
- Editor bisa menyetujui, menolak dengan alasan, menjadwalkan, dan mengarsipkan.
- Revisi dan audit log mencatat aktor dan waktu.

**D. Advertising**
- Campaign yang draft, rejected, paused, completed, atau di luar periode tidak tampil.
- Creative yang belum approved tidak tampil.
- Creative approved di campaign aktif dan slot aktif tampil.
- Tepi periode dan zona waktu diuji.
- Event duplikat tidak dihitung dua kali.
- CTR = klik valid ÷ impresi valid, termasuk kasus impresi nol.
- Label sponsor tampil, URL tujuan divalidasi, upload dibatasi.

**E. Form**
- Input wajib, format email, dan panjang pesan diuji.
- Spam dan rate limit bekerja.
- Komentar bisa dimoderasi, dan HTML berbahaya tidak dieksekusi.
- Bookmark/like tidak duplikat.

**Matriks role**
| Aksi | Visitor | Reader | Contributor | Editor | Admin |
|---|---|---|---|---|---|
| Baca artikel publik | Ya | Ya | Ya | Ya | Ya |
| Kelola artikel sendiri | Tidak | Tidak | Ya | Sesuai izin | Ya |
| Review artikel orang lain | Tidak | Tidak | Tidak | Ya | Ya |
| Publikasi artikel | Tidak | Tidak | Tidak | Ya | Ya |
| Kelola pengguna/role | Tidak | Tidak | Tidak | Terbatas | Ya |
| Kelola kampanye iklan | Tidak | Tidak | Tidak | Terbatas bila diberi izin | Ya |

**Security checklist**
- Tidak ada secret di repo, bundle, log, atau error.
- Semua operasi privat memeriksa autentikasi, role, dan ownership.
- Validasi server dan sanitasi output.
- Upload dibatasi ukuran, tipe, nama, dan akses.
- Rate limit diterapkan, dan pesan error tidak membocorkan detail.
- Privilege DB minimum, backup terlindungi.
- Dependency diperiksa.

**Performance & a11y checklist**
- Gambar terkompresi dan responsif.
- Diuji pada koneksi mobile.
- Pagination dengan query terindeks.
- Semua input berlabel, navigasi keyboard berfungsi, fokus terlihat, heading terstruktur, alt text ada.
- State loading, empty, error, dan success tidak merusak layout.

**Release checklist**
| Area | Sebelum rilis |
|---|---|
| Produk | Semua P0 selesai; acceptance criteria ditandatangani pemilik produk |
| Kode | Lint, typecheck, unit/integration, E2E smoke, production build lulus |
| Database | Migrasi direview; backup tersedia; restore pernah diuji |
| Keamanan | Role/ownership, upload, rate limit, secrets, headers diperiksa |
| Konten | Artikel uji dibersihkan; kategori, gambar, sumber, metadata diperiksa |
| SEO | Sitemap, robots, canonical, metadata, OG, broken links |
| Legal & privasi | Privacy policy, terms, kebijakan editorial/iklan |
| Operasional | Monitoring, alert, kontak admin, rollback plan |
| Pascarilis | Smoke test produksi, log, form kontak, publikasi, delivery iklan |

**Klasifikasi bug**
| Severity | Definisi | Tindakan |
|---|---|---|
| Critical | Kebocoran data, auth bypass, data hilang, situs utama mati | Hentikan rilis atau rollback, tangani segera |
| High | Fitur inti gagal atau akses role salah | Perbaiki sebelum rilis |
| Medium | Fitur non-inti terganggu, ada workaround | Prioritaskan sesuai dampak |
| Low | Masalah visual atau teks kecil | Masuk backlog |

---

## Lampiran

### A. Keputusan produk yang masih terbuka
| Keputusan | Saran awal | Kapan |
|---|---|---|
| Nama merek final | Nama kerja dulu; cek domain & merek | Sebelum identitas publik |
| Akun pembaca | Tunda bila komentar/bookmark belum perlu | Sebelum reader engagement |
| Kontributor dibayar? | Kebijakan tertulis + perjanjian kontribusi | Sebelum menerima kontributor |
| Portal pengiklan mandiri | Manual oleh admin di MVP | Setelah proses kampanye berulang |
| Pembayaran | Pencatatan manual; jangan simpan data kartu | Sebelum integrasi gateway |
| Komentar | Aktifkan bila moderasi & anti-spam siap | Sebelum fitur komentar dirilis |

### B. Template ADR
Judul · Status (Proposed / Accepted / Superseded) · Konteks · Keputusan · Alternatif · Konsekuensi.

### C. Template task
ID/Judul (misalnya `EDIT-04 — Submit artikel untuk review`) · Epic · Priority · Deskripsi · Dependency · Acceptance criteria · Test · Status (Backlog / Ready / In Progress / Review / Done).

### D. Glosarium
| Istilah | Arti |
|---|---|
| PRD | Dokumen kebutuhan produk |
| TDD | Dokumen desain teknis |
| MVP | Versi terkecil yang bernilai dan bisa dipakai |
| RBAC | Kontrol akses berbasis peran |
| CRUD | Create, Read, Update, Delete |
| ERD | Diagram relasi data |
| CTR | Klik valid dibagi impresi valid |
| CI/CD | Continuous Integration / Delivery |
| E2E | Pengujian alur pengguna menyeluruh |
| ADR | Catatan keputusan arsitektur |

### E. Catatan penggunaan
Dokumen ini adalah baseline v1.0. Ia tidak menggantikan audit kode, konsultasi hukum, atau pengujian keamanan profesional. Jangan aktifkan iklan atau fitur yang mengumpulkan data sebelum tujuan, transparansi, dan perlindungan privasinya jelas.
