import { getTestPayload } from '../helpers/payload'
import { seedE2E } from './helpers/seed'

export default async function globalSetup() {
  await seedE2E(await getTestPayload())
}
