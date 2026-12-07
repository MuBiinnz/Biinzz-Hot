# Aturan Paten 03 — Mekanisme Git ke GitHub

Repo: `MuBiinnz/Biinzz-Hot` · branch utama: `main`

User memberi **izin tetap** kepada AI untuk commit, push, membuat PR, merge, dan menghapus
branch secara otomatis atas nama akun GitHub yang sedang login (`gh api user --jq .login`).

## Langkah wajib setiap prompt

### 1. Sinkronisasi di awal (sebelum mengerjakan apa pun)

```bash
git checkout main
git pull --ff-only origin main
git status            # harus bersih; kalau tidak, laporkan ke user sebelum lanjut
```

Lalu buat branch kerja:

```bash
git checkout -b <jenis>/<YYYYMMDD>-<topik-singkat>   # jenis: feat | docs | fix | chore
```

### 2. Kerjakan instruksi utama, lalu commit otomatis

- Kerjakan perintah user dan update dokumentasi (`docs/aturan/02-dokumentasi.md`).
- Pesan commit wajib detail dan **hanya menyebut yang berubah**:

```text
<jenis>(<area>): <ringkasan singkat>

- <perubahan spesifik 1, dengan path>
- <perubahan spesifik 2, dengan path>
```

```bash
git add <file yang memang berubah>     # hindari `git add -A` tanpa cek `git status`
git commit -m "<pesan>"
git push -u origin <branch>
```

### 3. Buat Pull Request, setelah semua instruksi selesai dan tidak menunggu apa pun

```bash
gh pr create --base main --head <branch> --title "<judul>" --body "<ringkasan + daftar perubahan>"
```

#### 3.1 Cek konflik

```bash
gh pr view <no> --json mergeable,mergeStateStatus
```

- `MERGEABLE` + `CLEAN` → lanjut ke langkah 4.
- `CONFLICTING` → `git pull --rebase origin main` di branch, selesaikan konflik, push ulang, cek lagi.
  Kalau konflik menyangkut keputusan isi, **berhenti dan tanya user**.

### 4. Merge otomatis atas nama akun yang login

```bash
gh pr merge <no> --squash
```

### 5. Pastikan merge tuntas

```bash
gh pr view <no> --json state,mergedAt     # state harus MERGED
```

### 6. Hapus branch PR (remote + lokal) saat itu juga

```bash
git checkout main && git pull --ff-only origin main
git push origin --delete <branch>
git branch -D <branch>
```

### 7. Cek ulang, tidak boleh ada yang tertinggal

```bash
git status                       # bersih
git log origin/main -1 --oneline # commit merge ada
gh pr list --state open          # tidak ada PR menggantung dari sesi ini
git branch -a                    # hanya main
```

### 8. Bersihkan sisa proses

```bash
git fetch --prune
git remote prune origin
git gc --prune=now --quiet
```

Hapus juga file sementara yang tidak sengaja dibuat di workspace (cek `git status --ignored`).

## Kapan boleh berhenti / tanya user

- Konflik yang butuh keputusan isi.
- Push/merge ditolak (branch protection, auth, CI gagal); laporkan pesan error apa adanya.
- File berisi rahasia terdeteksi akan ter-commit.
