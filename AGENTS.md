# BiinzzHot — Aturan Paten untuk AI Agent

> **WAJIB DIBACA PERTAMA.** Setiap AI (Claude, Codex, Cursor, Gemini, dll.) yang menerima
> perintah di workspace ini harus membaca file ini dan semua file di `docs/aturan/`
> **sebelum** melakukan tindakan apa pun. Aturan ini berlaku untuk workspace utama dan
> semua workstream di dalamnya (`02-workstreams/*`).

Repo: <https://github.com/MuBiinnz/Biinzz-Hot>

## Urutan baca wajib (setiap sesi baru / prompt pertama)

1. `AGENTS.md` (file ini)
2. `docs/aturan/01-format-respon.md`: format wajib setiap respon
3. `docs/aturan/02-dokumentasi.md`: semua kegiatan wajib didokumentasikan ke `.md`
4. `docs/aturan/03-git-workflow.md`: pull → kerja → commit → PR → merge → bersih
5. `docs/MASTER-PLAN.md`: tahapan, status, dan kriteria PASS
6. Log terakhir di `docs/log/` dan `INDEX.md`: konteks kerja terakhir

Kalau ada workstream yang sedang dikerjakan, baca juga `02-workstreams/<nama>/README.md`.

## Ringkasan aturan paten

| # | Aturan | Detail |
|---|--------|--------|
| 1 | Baca aturan dulu | Urutan di atas, sebelum tindakan pertama |
| 2 | Git pull di awal setiap prompt | `docs/aturan/03-git-workflow.md` langkah 1 |
| 3 | Dokumentasikan semua kegiatan ke `.md` | `docs/aturan/02-dokumentasi.md` |
| 4 | Respon wajib memuat 6 blok progres | `docs/aturan/01-format-respon.md` |
| 5 | Selesai kerja: commit → PR → cek konflik → merge → hapus branch → bersih | `docs/aturan/03-git-workflow.md` |

## Prinsip

- File `.md` di repo ini adalah **memori bersama**. AI mana pun harus bisa melanjutkan
  pekerjaan hanya dengan membaca repo, tanpa memori percakapan sebelumnya.
- Jangan simpan rahasia (token, password, `.env`, data pribadi) di repo ini. Repo bersifat **publik**.
- Perubahan kecil dan spesifik. Jangan ubah hal di luar perintah user.
- Bahasa dokumentasi: Bahasa Indonesia.
