import { HalamanCMS, metadataHalaman } from '@/components/perusahaan/HalamanCMS'

export const generateMetadata = () => metadataHalaman('tentang')

export default function Halaman() {
  return <HalamanCMS slug="tentang" />
}
