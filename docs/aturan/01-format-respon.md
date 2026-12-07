# Aturan Paten 01 — Format Respon AI

Setiap respon akhir AI (setelah menjalankan perintah user) **wajib** ditutup dengan blok
**Status Master Plan** berikut. Sumber datanya `docs/MASTER-PLAN.md`; update file itu dulu,
baru tulis blok ini, supaya isinya selalu sama.

## Template

```markdown
## Status Master Plan

1. **Daftar tahapan master plan**
   - T1 — <nama> — ✅ Selesai / 🔄 Berjalan / ⏳ Belum
   - T2 — ...
2. **Tahapan yang sudah selesai:** T1, T2, ...
3. **Tahapan sebelumnya (yang dikerjakan sebelum ini):** T<n> — <nama>, <ringkasan 1 kalimat>
4. **Tahapan aktual:** T<n> — <nama>. Status di respon ini: ✅ Selesai / 🔄 Belum selesai (alasan)
5. **Tahapan selanjutnya:** T<n> — <nama>. Yang harus dilakukan:
   - <langkah konkret 1>
   - <langkah konkret 2>
6. **Progress menuju PASS:** <xx>% (<tahap selesai>/<total tahap>), [██████░░░░]
```

## Aturan pengisian

- Persentase = jumlah tahap berstatus ✅ dibagi total tahap di master plan, dibulatkan.
  Tahap yang setengah jalan tidak dihitung.
- "Tahapan sebelumnya" = tahap terakhir yang dikerjakan **sebelum** respon ini, diambil dari
  `docs/log/`.
- Kalau perintah user tidak menyentuh master plan (mis. pertanyaan singkat), blok tetap
  ditampilkan dengan status terakhir dan catatan "tidak ada perubahan tahap".
- Kalau master plan bertambah tahap, persentase dihitung ulang dari total baru.
