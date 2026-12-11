# Konteks build = folder kode/ (agar bun.lock workspace tersedia):
#   docker build -f apps/web/Dockerfile -t biinzz-web .
# Tidak ada NEXT_PUBLIC_* / domain / kunci situs yang dibakar ke image.

# ---- Tahap 1: pasang dependensi ----
FROM oven/bun:1 AS deps
WORKDIR /app
COPY package.json bun.lock ./
COPY apps/web/package.json apps/web/package.json
RUN bun install --frozen-lockfile

# ---- Tahap 2: build (next build dijalankan Node 22) ----
FROM node:22-slim AS build
WORKDIR /app
COPY --from=oven/bun:1 /usr/local/bin/bun /usr/local/bin/bun
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/web/node_modules ./apps/web/node_modules
COPY package.json bun.lock ./
COPY apps/web ./apps/web
WORKDIR /app/apps/web
# Build memanggil `next build` langsung (tanpa hook npm `prebuild`), jadi salin decoder 3D ke public/three/ di sini.
RUN node scripts/salin-decoder.mjs
# Placeholder hanya untuk tahap ini (config Payload membaca env saat import).
# Dipasang inline pada perintah, tidak menjadi ENV dan tidak ikut ke image akhir.
RUN DATABASE_URI=postgresql://placeholder:placeholder@localhost:5432/placeholder \
    PAYLOAD_SECRET=placeholder-build-only \
    NEXT_TELEMETRY_DISABLED=1 \
    NODE_OPTIONS="--no-deprecation --max-old-space-size=4096" \
    node node_modules/next/dist/bin/next build

# ---- Tahap 3: runtime ----
FROM node:22-slim AS runtime
LABEL org.opencontainers.image.source="https://github.com/MuBiinnz/Biinzz-Hot"
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    MEDIA_DIR=/app/media
WORKDIR /app
RUN groupadd --system --gid 1001 app && useradd --system --uid 1001 --gid app app
COPY --from=build --chown=app:app /app/apps/web/.next/standalone ./
COPY --from=build --chown=app:app /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=build --chown=app:app /app/apps/web/public ./apps/web/public
# Folder media fallback (bila R2 tidak diatur) harus bisa ditulis user non-root.
RUN mkdir -p /app/media && chown app:app /app/media
USER app
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/api/sehat').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
# Migrasi dijalankan saat boot oleh src/instrumentation.ts (prodMigrations); gagal -> proses exit 1.
CMD ["node", "apps/web/server.js"]
