import { HalamanCMS, metadataHalaman } from '@/components/perusahaan/HalamanCMS'

export const generateMetadata = () => metadataHalaman('syarat')

export default function Halaman() {
  return <HalamanCMS slug="syarat" />
}
