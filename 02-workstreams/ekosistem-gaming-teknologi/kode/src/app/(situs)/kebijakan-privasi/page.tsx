import { HalamanCMS, metadataHalaman } from '@/components/perusahaan/HalamanCMS'

export const generateMetadata = () => metadataHalaman('kebijakan-privasi')

export default function Halaman() {
  return <HalamanCMS slug="kebijakan-privasi" />
}
