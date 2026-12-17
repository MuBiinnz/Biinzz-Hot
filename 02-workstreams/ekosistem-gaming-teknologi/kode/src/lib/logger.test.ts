import { describe, expect, it } from 'vitest'

import { createLogger, redact } from './logger'

describe('redact', () => {
  it('menyensor key sensitif di objek bersarang dan array', () => {
    const hasil = redact({
      user: { email: 'a@b.c', name: 'Budi', password: 'p' },
      headers: { Authorization: 'Bearer x', cookie: 'c' },
      list: [{ token: 't', ok: 1 }],
      apiKey: 'k',
      PAYLOAD_SECRET: 's',
    })
    expect(hasil).toEqual({
      user: { email: '[REDACTED]', name: 'Budi', password: '[REDACTED]' },
      headers: { Authorization: '[REDACTED]', cookie: '[REDACTED]' },
      list: [{ token: '[REDACTED]', ok: 1 }],
      apiKey: '[REDACTED]',
      PAYLOAD_SECRET: '[REDACTED]',
    })
  })

  it('aman untuk referensi melingkar', () => {
    const a: Record<string, unknown> = { nama: 'a' }
    a.diri = a
    expect(redact(a)).toEqual({ nama: 'a', diri: '[CIRCULAR]' })
  })

  it('mengubah Error menjadi objek name dan message', () => {
    const hasil = redact({ err: new TypeError('gagal') }) as { err: Record<string, unknown> }
    expect(hasil.err.name).toBe('TypeError')
    expect(hasil.err.message).toBe('gagal')
  })
})

describe('createLogger', () => {
  const buat = (level?: 'debug' | 'info' | 'warn' | 'error') => {
    const baris: string[] = []
    const log = createLogger({ level, write: (l) => baris.push(l) })
    return { log, baris }
  }

  it('menulis satu baris JSON dengan level, time, msg, dan konteks tersensor', () => {
    const { log, baris } = buat()
    log.info('lead masuk', { requestId: 'req-12345678', email: 'x@y.z' })
    expect(baris).toHaveLength(1)
    const data = JSON.parse(baris[0])
    expect(data).toMatchObject({
      level: 'info',
      msg: 'lead masuk',
      requestId: 'req-12345678',
      email: '[REDACTED]',
    })
    expect(new Date(data.time).toString()).not.toBe('Invalid Date')
  })

  it('tidak menulis log di bawah level minimum', () => {
    const { log, baris } = buat('warn')
    log.debug('d')
    log.info('i')
    log.warn('w')
    log.error('e')
    expect(baris.map((b) => JSON.parse(b).level)).toEqual(['warn', 'error'])
  })

  it('child menambahkan konteks tetap ke setiap baris', () => {
    const { log, baris } = buat()
    log.child({ modul: 'iklan' }).info('event')
    expect(JSON.parse(baris[0])).toMatchObject({ modul: 'iklan', msg: 'event' })
  })
})

describe('createLogger: saatError', () => {
  it('dipanggil hanya untuk level error, dengan konteks tersensor, termasuk dari child', () => {
    const dipanggil: [string, Record<string, unknown>][] = []
    const log = createLogger({
      write: () => {},
      saatError: (msg, entri) => dipanggil.push([msg, entri]),
    })
    log.info('info')
    log.warn('warn')
    log.error('gagal', { token: 'rahasia', path: '/x' })
    log.child({ modul: 'job' }).error('job gagal')
    expect(dipanggil).toEqual([
      ['gagal', { token: '[REDACTED]', path: '/x' }],
      ['job gagal', { modul: 'job' }],
    ])
  })
})
