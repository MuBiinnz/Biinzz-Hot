'use client'

const input = 'mt-1 w-full rounded border border-kontrol bg-permukaan text-teks px-3 py-2'

export function FormKontak({ wa }: { wa: string }) {
  return (
    <form
      method="post"
      onSubmit={(e) => {
        e.preventDefault()
        const fd = new FormData(e.currentTarget)
        const nama = String(fd.get('nama') ?? '').trim()
        const pesan = String(fd.get('pesan') ?? '').trim()
        window.location.href = `https://wa.me/${wa}?text=${encodeURIComponent(`Halo, saya ${nama}. ${pesan}`)}`
      }}
      className="mt-6 space-y-4"
    >
      <label className="block">
        Nama
        <input name="nama" required maxLength={100} className={input} />
      </label>
      <label className="block">
        Pesan
        <textarea name="pesan" required rows={4} maxLength={1000} className={input} />
      </label>
      <button type="submit" className="min-h-11 rounded bg-teks px-4 py-2 text-latar hover:bg-teks-2">
        Kirim lewat WhatsApp
      </button>
    </form>
  )
}
