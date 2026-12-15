import { HalamanCMS, metadataHalaman } from '@/components/perusahaan/HalamanCMS'

export const generateMetadata = () => metadataHalaman('kebijakan-editorial')

export default function Halaman() {
  return <HalamanCMS slug="kebijakan-editorial" />
}
