import { HalamanCMS, metadataHalaman } from '@/components/perusahaan/HalamanCMS'

export const generateMetadata = () => metadataHalaman('kebijakan-iklan')

export default function Halaman() {
  return <HalamanCMS slug="kebijakan-iklan" />
}
