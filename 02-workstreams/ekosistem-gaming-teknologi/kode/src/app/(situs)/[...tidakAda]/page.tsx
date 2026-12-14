import { notFound } from 'next/navigation'

// Aplikasi punya dua root layout ((situs) dan (payload)), jadi URL yang tidak cocok
// diarahkan ke sini agar memakai not-found.tsx situs, bukan 404 bawaan Next.
export default function TidakAda() {
  notFound()
}
