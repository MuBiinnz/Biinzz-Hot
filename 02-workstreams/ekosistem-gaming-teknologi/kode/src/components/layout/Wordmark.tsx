/**
 * Wordmark teks sementara (logo resmi belum ada, R-23). Bagian "Hot" diberi aksen
 * bila nama situs berakhiran "Hot"; nama lain ditampilkan apa adanya.
 */
export function Wordmark({ nama }: { nama: string }) {
  const cocok = /^(.*?)(hot)$/i.exec(nama)
  return (
    <span className="font-display text-xl font-bold tracking-tight">
      {cocok ? (
        <>
          {cocok[1]}
          <span className="text-aksen-teks">{cocok[2]}</span>
        </>
      ) : (
        nama
      )}
    </span>
  )
}
