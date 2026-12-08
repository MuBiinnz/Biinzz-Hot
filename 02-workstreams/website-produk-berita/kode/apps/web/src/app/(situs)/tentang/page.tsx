import Link from 'next/link'

export const metadata = { title: 'Tentang | Biinzz', description: 'Studio kecil: jasa pembuatan website, etalase game, dan portal berita.' }

export default function Tentang() {
  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-3xl font-bold">Tentang Biinzz</h1>
      <p>Biinzz adalah studio kecil yang membuat website, mengumpulkan game buatan developer independen, dan menerbitkan berita seputar keduanya.</p>
      <section className="space-y-2">
        <h2 className="text-xl font-bold">Jasa pembuatan website</h2>
        <p>
          Kami membuat landing page, website usaha, dan toko online. Ceritakan kebutuhanmu lewat{' '}
          <Link href="/jasa-web/brief" className="underline">formulir brief</Link>, lalu kita lanjut ngobrol di WhatsApp.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="text-xl font-bold">Etalase game</h2>
        <p>
          Game dari developer yang sudah disetujui ditampilkan di halaman <Link href="/produk" className="underline">Produk</Link>,
          lengkap dengan tautan ke toko resminya.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="text-xl font-bold">Portal berita</h2>
        <p>
          <Link href="/berita" className="underline">Berita</Link> ditulis oleh kontributor. Artikel bersponsor dan promo diberi label, dan
          kutipan dari sumber lain selalu mencantumkan tautan sumbernya.
        </p>
      </section>
      <p>
        Ingin ikut menulis atau memajang game? <Link href="/daftar" className="underline">Daftar sebagai kontributor</Link>.
      </p>
    </div>
  )
}
