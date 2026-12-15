import type {
  DefaultNodeTypes,
  SerializedAutoLinkNode,
  SerializedLinkNode,
} from '@payloadcms/richtext-lexical'
import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import { type JSXConvertersFunction, RichText } from '@payloadcms/richtext-lexical/react'
import type { ReactNode } from 'react'

import { hrefAman, hrefEksternal } from '@/lib/url'

/** Tautan internal Lexical ke dokumen lain: hanya artikel yang punya URL publik. */
function hrefInternal(node: SerializedLinkNode): string | null {
  const doc = node.fields.doc
  if (doc?.relationTo === 'articles' && typeof doc.value === 'object' && doc.value) {
    const slug = (doc.value as { slug?: string }).slug
    return slug ? `/berita/${slug}` : null
  }
  return null
}

function Tautan({
  node,
  children,
  sponsored,
}: {
  node: SerializedLinkNode | SerializedAutoLinkNode
  children: ReactNode
  sponsored: boolean
}) {
  const href =
    node.fields.linkType === 'internal'
      ? hrefInternal(node as SerializedLinkNode)
      : hrefAman(node.fields.url)
  // href berbahaya/tidak dikenal: tampilkan teksnya saja, tanpa tautan (tanpa kontrol mati).
  if (!href) return <>{children}</>
  const eksternal = hrefEksternal(href)
  const tabBaru = eksternal && !!node.fields.newTab
  const rel = eksternal
    ? ['noopener', 'noreferrer', ...(sponsored ? ['sponsored'] : [])].join(' ')
    : undefined
  return (
    <a href={href} rel={rel} target={tabBaru ? '_blank' : undefined}>
      {children}
      {tabBaru && <span className="sr-only"> (tab baru)</span>}
    </a>
  )
}

const buatKonverter =
  (sponsored: boolean): JSXConvertersFunction<DefaultNodeTypes> =>
  ({ defaultConverters }) => ({
    ...defaultConverters,
    link: ({ node, nodesToJSX }) => (
      <Tautan node={node} sponsored={sponsored}>
        {nodesToJSX({ nodes: node.children })}
      </Tautan>
    ),
    autolink: ({ node, nodesToJSX }) => (
      <Tautan node={node} sponsored={sponsored}>
        {nodesToJSX({ nodes: node.children })}
      </Tautan>
    ),
    // Halaman hanya punya satu H1 (judul artikel); H1 di isi diturunkan ke H2.
    heading: ({ node, nodesToJSX }) => {
      const Tag = node.tag === 'h1' ? 'h2' : node.tag
      return <Tag>{nodesToJSX({ nodes: node.children })}</Tag>
    },
  })

/** Isi artikel dari Lexical, dirender tanpa HTML mentah dan dengan href yang disaring. */
export function IsiArtikel({
  data,
  sponsored = false,
}: {
  data: SerializedEditorState
  sponsored?: boolean
}) {
  return (
    <RichText
      data={data}
      converters={buatKonverter(sponsored)}
      className="isi-artikel"
      disableIndent
      disableTextAlign
    />
  )
}
