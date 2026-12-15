'use server'

import config from '@payload-config'
import { headers } from 'next/headers'
import { getPayload } from 'payload'

import type { SumberLead } from '@/domain/lead/skema'
import { getEnv } from '@/lib/env'

import { ambilIp } from './keamanan'
import { type HasilForm, prosesLead } from './proses'

async function kirim(sumber: SumberLead, formData: FormData): Promise<HasilForm> {
  const env = getEnv()
  const input = Object.fromEntries(
    [...formData.entries()].map(([k, v]) => [k, typeof v === 'string' ? v : undefined]),
  )
  return prosesLead({
    payload: await getPayload({ config }),
    sumber,
    input,
    ip: ambilIp(await headers()),
    garam: env.PAYLOAD_SECRET,
    turnstileSecret: env.TURNSTILE_SECRET_KEY,
  })
}

export async function kirimKontak(_sebelum: HasilForm, formData: FormData) {
  return kirim('kontak', formData)
}

export async function kirimPasangIklan(_sebelum: HasilForm, formData: FormData) {
  return kirim('advertise', formData)
}
