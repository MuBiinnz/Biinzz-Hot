/**
 * Dijalankan sebelum halaman dilukis agar tidak ada kedipan tema yang salah.
 * Urutan: pilihan tersimpan di perangkat, lalu preferensi sistem.
 */
const SKRIP = `(function(){try{var t=localStorage.getItem('tema');if(t!=='light'&&t!=='dark'){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.dataset.theme=t}catch(e){}})()`

export function SkripTema() {
  return <script dangerouslySetInnerHTML={{ __html: SKRIP }} />
}
