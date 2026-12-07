const URL_VERIFIKASI = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'

export async function verifikasiTurnstile(token: string, ip?: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY
  if (!secret || !token) return false
  const form = new FormData()
  form.append('secret', secret)
  form.append('response', token)
  if (ip) form.append('remoteip', ip)
  try {
    const res = await fetch(URL_VERIFIKASI, { method: 'POST', body: form })
    const json = (await res.json()) as { success?: boolean }
    return json.success === true
  } catch {
    return false
  }
}
