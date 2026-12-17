/**
 * Logger terstruktur: satu baris JSON per entri ke stdout/stderr (TDD §8).
 * Key sensitif disensor otomatis agar password, token, dan data pribadi tidak masuk log.
 */

import { kirimAlert } from './alert'

export type Level = 'debug' | 'info' | 'warn' | 'error'
type Konteks = Record<string, unknown>

const URUTAN: Record<Level, number> = { debug: 10, info: 20, warn: 30, error: 40 }
const KEY_SENSITIF = /pass(word)?|token|secret|authorization|cookie|e-?mail|api[-_]?key|salt|hash/i
const SENSOR = '[REDACTED]'
const KEDALAMAN_MAKS = 8

export function redact(nilai: unknown): unknown {
  const dilihat = new WeakSet<object>()

  const jalan = (v: unknown, kedalaman: number): unknown => {
    if (v instanceof Error) {
      return {
        name: v.name,
        message: v.message,
        ...(process.env.NODE_ENV !== 'production' && { stack: v.stack }),
      }
    }
    if (v === null || typeof v !== 'object') return v
    if (dilihat.has(v)) return '[CIRCULAR]'
    if (kedalaman >= KEDALAMAN_MAKS) return '[DEPTH]'
    dilihat.add(v)

    if (Array.isArray(v)) return v.map((x) => jalan(x, kedalaman + 1))
    return Object.fromEntries(
      Object.entries(v).map(([k, x]) => [
        k,
        KEY_SENSITIF.test(k) ? SENSOR : jalan(x, kedalaman + 1),
      ]),
    )
  }

  return jalan(nilai, 0)
}

export interface Logger {
  debug(msg: string, ctx?: Konteks): void
  info(msg: string, ctx?: Konteks): void
  warn(msg: string, ctx?: Konteks): void
  error(msg: string, ctx?: Konteks): void
  child(ctx: Konteks): Logger
}

interface OpsiLogger {
  level?: Level
  base?: Konteks
  write?: (baris: string, level: Level) => void
  /** Dipanggil untuk setiap entri level error, dengan konteks yang sudah disensor. */
  saatError?: (msg: string, entri: Konteks) => void
}

const tulisDefault = (baris: string, level: Level) => {
  if (level === 'error' || level === 'warn') process.stderr.write(baris + '\n')
  else process.stdout.write(baris + '\n')
}

export function createLogger({
  level = 'info',
  base = {},
  write = tulisDefault,
  saatError,
}: OpsiLogger = {}): Logger {
  const catat = (lv: Level, msg: string, ctx?: Konteks) => {
    if (URUTAN[lv] < URUTAN[level]) return
    const entri = redact({ ...base, ...ctx }) as Konteks
    write(JSON.stringify({ level: lv, time: new Date().toISOString(), msg, ...entri }), lv)
    if (lv === 'error') saatError?.(msg, entri)
  }

  return {
    debug: (m, c) => catat('debug', m, c),
    info: (m, c) => catat('info', m, c),
    warn: (m, c) => catat('warn', m, c),
    error: (m, c) => catat('error', m, c),
    child: (ctx) => createLogger({ level, base: { ...base, ...ctx }, write, saatError }),
  }
}

const levelEnv = process.env.LOG_LEVEL as Level | undefined

export const logger = createLogger({
  level: levelEnv && levelEnv in URUTAN ? levelEnv : 'info',
  saatError: (msg, entri) => void kirimAlert(msg, entri),
})
