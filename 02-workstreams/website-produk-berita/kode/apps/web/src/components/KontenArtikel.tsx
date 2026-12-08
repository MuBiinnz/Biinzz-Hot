import { RichText, defaultJSXConverters, type JSXConverters } from '@payloadcms/richtext-lexical/react'
import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import { tautanAman } from '@/lib/tautanAman'

// Tautan dengan skema berbahaya (javascript:, data:, dll.) dirender sebagai teks biasa tanpa <a href>.
const konverter: JSXConverters = {
  ...defaultJSXConverters,
  link: ({ node, nodesToJSX }) => {
    const anak = nodesToJSX({ nodes: node.children })
    const href = node.fields.linkType === 'internal' ? undefined : tautanAman(node.fields.url)
    if (!href) return <span>{anak}</span>
    return (
      <a href={href} rel={node.fields.newTab ? 'noopener noreferrer' : undefined} target={node.fields.newTab ? '_blank' : undefined}>
        {anak}
      </a>
    )
  },
  autolink: ({ node, nodesToJSX }) => {
    const anak = nodesToJSX({ nodes: node.children })
    const href = tautanAman(node.fields.url)
    if (!href) return <span>{anak}</span>
    return (
      <a href={href} rel={node.fields.newTab ? 'noopener noreferrer' : undefined} target={node.fields.newTab ? '_blank' : undefined}>
        {anak}
      </a>
    )
  },
}

export function KontenArtikel({ data }: { data: SerializedEditorState }) {
  return <RichText data={data} converters={konverter} />
}
