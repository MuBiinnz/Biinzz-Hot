const SKEMA_AMAN = new Set(['http:', 'https:', 'mailto:'])

// Hanya http(s), mailto, path relatif (/...) dan anchor (#...). Selain itu href dibuang.
export function tautanAman(url: string | null | undefined): string | undefined {
  if (typeof url !== 'string') return undefined
  const u = url.trim()
  if (!u) return undefined
  // Karakter kontrol disisipkan untuk mengelabui parser skema (mis. "java\nscript:").
  if (/[\u0000-\u001f\u007f]/.test(u)) return undefined
  if (u.startsWith('#')) return u
  if (u.startsWith('/')) return u.startsWith('//') || u.startsWith('/\\') ? undefined : u
  try {
    return SKEMA_AMAN.has(new URL(u).protocol) ? u : undefined
  } catch {
    return undefined
  }
}
