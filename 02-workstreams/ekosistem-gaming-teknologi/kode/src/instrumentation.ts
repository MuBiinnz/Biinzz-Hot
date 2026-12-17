import type { Instrumentation } from 'next'

/**
 * Error request yang tidak tertangani (render halaman, route handler, server action) dicatat
 * sebagai log error terstruktur, sehingga ikut memicu alert webhook (QA-07). Query string
 * dibuang dari path karena bisa berisi isian pengguna.
 */
export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  const { logger } = await import('./lib/logger')
  const e = err as { digest?: unknown }
  logger.error('request gagal', {
    err,
    digest: typeof e?.digest === 'string' ? e.digest : undefined,
    method: request.method,
    path: request.path.split('?')[0],
    routePath: context.routePath,
    routeType: context.routeType,
  })
}
