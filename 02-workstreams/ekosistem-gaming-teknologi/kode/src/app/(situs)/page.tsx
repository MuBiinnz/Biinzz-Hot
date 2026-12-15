import { Kartu } from '@/components/ui/Kartu'
import { Lencana } from '@/components/ui/Lencana'
import { Tombol } from '@/components/ui/Tombol'
import { ambilPengaturanSitus } from '@/lib/pengaturan-situs'

// Beranda sementara selama pembangunan: hanya menyebut yang memang direncanakan (PRD),
// tanpa angka, testimoni, atau tombol ke halaman yang belum ada (R-17, R-24, R-38).
export default async function BerandaPage() {
  const { kontak } = await ambilPengaturanSitus()

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <section className="py-14 sm:py-20">
        <Lencana nada="aksen">Segera hadir</Lencana>
        <h1 className="mt-5 max-w-3xl text-4xl font-bold sm:text-5xl lg:text-6xl">
          Berita <span className="text-aksen-teks">gaming</span> &amp; teknologi, plus jasa bikin
          website dan aplikasi.
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-teks-redup">
          Situs ini sedang dibangun. Portal berita, daftar layanan, dan halaman kontak akan dibuka
          bertahap.
        </p>
        {kontak?.email && (
          <div className="mt-8">
            <Tombol href={`mailto:${kontak.email}`}>Kirim email ke tim kami</Tombol>
          </div>
        )}
      </section>

      <section aria-labelledby="judul-rencana" className="pb-8">
        <h2 id="judul-rencana" className="text-2xl font-bold sm:text-3xl">
          Yang sedang kami siapkan
        </h2>
        <div className="mt-6 grid gap-4 md:grid-cols-5">
          <Kartu as="article" hud className="md:col-span-3">
            <h3 className="text-xl font-bold">Portal berita</h3>
            <p className="mt-2 text-teks-redup">
              Berita game mobile, PC dan konsol, Roblox, ulasan, jadwal rilis, teknologi, aplikasi,
              AI, serta tips dan panduan.
            </p>
          </Kartu>
          <Kartu as="article" className="md:col-span-2">
            <h3 className="text-xl font-bold">Jasa digital</h3>
            <p className="mt-2 text-teks-redup">
              Pembuatan company profile, portal berita, toko online, landing page, web app, dan
              aplikasi mobile.
            </p>
          </Kartu>
        </div>
      </section>
    </div>
  )
}
