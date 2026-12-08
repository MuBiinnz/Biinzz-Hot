const HOST_YOUTUBE = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com'])

function parse(url: string): URL | null {
  try {
    const u = new URL(url)
    return u.protocol === 'https:' ? u : null
  } catch {
    return null
  }
}

export function idYoutube(url: string): string | null {
  const u = parse(url)
  if (!u) return null
  let id: string | null | undefined
  if (u.hostname === 'youtu.be') id = u.pathname.slice(1)
  else if (HOST_YOUTUBE.has(u.hostname)) {
    if (u.pathname === '/watch') id = u.searchParams.get('v')
    else if (u.pathname.startsWith('/shorts/')) id = u.pathname.slice('/shorts/'.length)
  }
  id = id?.split('/')[0]
  return id && /^[\w-]+$/.test(id) ? id : null
}

export const adalahUrlYoutube = (url: string): boolean => idYoutube(url) !== null

export const adalahUrlHttps = (url: string): boolean => parse(url) !== null

export function adalahUrlDemo(url: string, asal: string | undefined): boolean {
  if (!asal) return false
  try {
    return new URL(url).origin === new URL(asal).origin
  } catch {
    return false
  }
}
