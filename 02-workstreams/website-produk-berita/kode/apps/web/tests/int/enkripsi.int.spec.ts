import { describe, expect, it } from 'vitest'
import { dekripsi, enkripsi } from '@/lib/enkripsi'

describe('enkripsi', () => {
  it('dekripsi membalikkan enkripsi', () => {
    expect(dekripsi(enkripsi('abc'))).toBe('abc')
  })

  it('IV acak membuat hasil berbeda', () => {
    expect(enkripsi('abc')).not.toBe(enkripsi('abc'))
  })
})
