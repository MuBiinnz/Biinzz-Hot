/** Rasio kontras WCAG 2.x antara dua warna hex (#rgb atau #rrggbb). */
export function rasioKontras(a: string, b: string): number {
  const [la, lb] = [luminansi(a), luminansi(b)]
  const [terang, gelap] = la > lb ? [la, lb] : [lb, la]
  return (terang + 0.05) / (gelap + 0.05)
}

function luminansi(hex: string): number {
  const cocok = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex)
  if (!cocok) throw new Error(`Warna tidak valid: ${hex}`)
  const h = cocok[1].length === 3 ? [...cocok[1]].map((c) => c + c).join('') : cocok[1]
  const [r, g, bl] = [0, 2, 4].map((i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * bl
}
