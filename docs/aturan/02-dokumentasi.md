# Aturan Paten 02 — Semua Kegiatan Wajib Didokumentasikan ke `.md`

Tujuan: isi repo = memori AI. AI mana pun yang membuka repo ini harus mendapat konteks
yang **1:1** dengan apa yang sudah terjadi, tanpa bergantung pada memori percakapan.

## Apa yang wajib dicatat

Setiap perintah user yang menghasilkan perubahan, keputusan, atau temuan, baik di workspace
utama maupun di workstream mana pun.

| Kejadian | Ditulis ke |
|----------|------------|
| Kegiatan per sesi/prompt (apa yang diminta, apa yang dikerjakan, file berubah, hasil) | `docs/log/YYYY-MM-DD.md` (workspace) atau `02-workstreams/<nama>/LOG.md` (workstream) |
| Perubahan tahap / progres | `docs/MASTER-PLAN.md` |
| Keputusan penting + alasannya | `03-pengetahuan/keputusan/YYYY-MM-DD-<topik>.md` |
| Catatan kerja harian user | `01-harian/YYYY/MM/YYYY-MM-DD.md` |
| Workstream baru | `02-workstreams/<nama>/` dari `templates/workstream/` + baris di `INDEX.md` |
| Perubahan aturan | file terkait di `docs/aturan/` + catat di log |

## Format entri log

```markdown
## HH:MM — <judul singkat>
- **Perintah user:** <ringkas>
- **Dikerjakan:** <poin-poin>
- **File berubah:** <daftar path>
- **Hasil / status:** <selesai / tertunda + alasan>
- **PR:** <link PR jika ada>
```

## Aturan tambahan

- Catat **sebelum commit**, supaya log ikut masuk ke commit/PR yang sama.
- Tulis fakta, bukan rencana yang belum terjadi. Rencana masuk ke master plan atau README workstream.
- Jangan tulis rahasia atau data pribadi (repo publik).
- Setelah menambah workstream atau file harian, jalankan `scripts/ws.sh index` agar `INDEX.md` sinkron.
