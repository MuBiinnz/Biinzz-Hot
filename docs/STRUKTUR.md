# Struktur Folder Workspace

Struktur ini dirancang untuk kerja harian dan **tumbuh dinamis**: folder baru dibuat dari
template oleh `scripts/ws.sh`, bukan ditulis manual, sehingga bentuknya selalu konsisten
dan `INDEX.md` selalu sinkron.

```text
BiinzzHot/
├── AGENTS.md                 # aturan paten (wajib dibaca AI pertama kali)
├── CLAUDE.md                 # pengarah Claude Code → AGENTS.md
├── README.md                 # pengantar repo
├── INDEX.md                  # daftar isi otomatis (workstream & catatan harian terbaru)
├── 00-inbox/                 # tangkapan cepat: ide, tugas mentah, file masuk belum disortir
├── 01-harian/YYYY/MM/        # catatan kerja harian: YYYY-MM-DD.md
├── 02-workstreams/<nama>/    # satu folder per proyek/alur kerja
│   ├── README.md             #   tujuan, status, tahapan workstream
│   ├── LOG.md                #   log kegiatan workstream
│   ├── catatan/              #   catatan kerja & riset
│   └── hasil/                #   output/deliverable
├── 03-pengetahuan/
│   ├── keputusan/            # catatan keputusan: YYYY-MM-DD-<topik>.md
│   └── referensi/            # materi rujukan yang dipakai lintas workstream
├── 04-arsip/                 # workstream / catatan yang sudah selesai dipindah ke sini
├── docs/
│   ├── MASTER-PLAN.md        # tahapan & kriteria PASS workspace
│   ├── STRUKTUR.md           # file ini
│   ├── aturan/               # aturan paten (01 format respon, 02 dokumentasi, 03 git)
│   └── log/                  # log kegiatan AI per tanggal: YYYY-MM-DD.md
├── templates/                # template harian, workstream, keputusan
└── scripts/ws.sh             # pembuat entri & generator INDEX.md
```

## Alur harian

1. Pagi: `scripts/ws.sh hari` → membuat `01-harian/YYYY/MM/YYYY-MM-DD.md` dari template.
2. Hal baru yang belum jelas tempatnya → taruh di `00-inbox/`, sortir di akhir hari.
3. Pekerjaan yang berlanjut lebih dari sehari → `scripts/ws.sh workstream <nama>`.
4. Keputusan penting → `scripts/ws.sh keputusan <topik>`.
5. Workstream selesai → `scripts/ws.sh arsip <nama>` (pindah ke `04-arsip/`).
6. Setiap perintah di atas menjalankan ulang `INDEX.md` secara otomatis.

## Konvensi nama

- Nama workstream & topik: huruf kecil, pakai tanda hubung (`laporan-bulanan`, `riset-pasar`).
- Tanggal selalu `YYYY-MM-DD`.
- Prefix angka (`00-`…`04-`) menjaga urutan folder di editor dan file explorer.
