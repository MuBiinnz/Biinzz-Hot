# Image produksi BiinzzHot (QA-01). Konteks build = folder kode/:
#   docker build -t biinzzhot-web .
# Tidak ada rahasia, domain, atau kunci yang dibakar ke image: semuanya dibaca saat runtime.

# ---- 1. dependensi (persis sesuai package-lock) ----
FROM node:24-slim AS deps
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
RUN npm ci --no-audit --no-fund

# ---- 2. build ----
FROM node:24-slim AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Config Payload membaca env saat build. Nilai placeholder hanya untuk perintah ini:
# tidak menjadi ENV dan tidak ikut ke image akhir. Build tidak menyentuh database.
RUN DATABASE_URL=postgres://placeholder:placeholder@127.0.0.1:5432/placeholder \
    PAYLOAD_SECRET=placeholder-build-only-placeholder-build-only \
    NEXT_TELEMETRY_DISABLED=1 \
    npm run build

# ---- 3. runtime ----
FROM node:24-slim AS runtime
LABEL org.opencontainers.image.source="https://github.com/MuBiinnz/Biinzz-Hot"
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    MEDIA_DIR=/app/media
WORKDIR /app
RUN groupadd --system --gid 1001 app && useradd --system --uid 1001 --gid app app
COPY --from=build --chown=app:app /app/.next/standalone ./
COPY --from=build --chown=app:app /app/.next/static ./.next/static
# Media disimpan di volume; folder harus bisa ditulis user non-root.
RUN mkdir -p /app/media && chown app:app /app/media
USER app
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=90s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/api/sehat').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
# Migrasi berjalan otomatis saat start (payload.config prodMigrations); gagal = proses berhenti.
CMD ["node", "server.js"]
