/** URL database test: DATABASE_URL_TEST, atau nama DB dari DATABASE_URL + "_test". */
export function urlDbTest(): string {
  if (process.env.DATABASE_URL_TEST) return process.env.DATABASE_URL_TEST
  const asal = process.env.DATABASE_URL
  if (!asal)
    throw new Error('DATABASE_URL atau DATABASE_URL_TEST wajib diisi untuk test integrasi.')
  const url = new URL(asal)
  url.pathname = `${url.pathname.replace(/^\//, '')}_test`
  return url.toString()
}
