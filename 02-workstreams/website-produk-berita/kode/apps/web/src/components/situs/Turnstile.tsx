'use client'

import { useEffect, useRef } from 'react'

type TurnstileApi = { render: (el: HTMLElement, opts: { sitekey: string }) => string; remove: (id: string) => void }
declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

const SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

export function Turnstile({ siteKey }: { siteKey: string }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let widgetId: string | undefined
    const pasang = () => {
      if (ref.current && window.turnstile && widgetId === undefined) {
        widgetId = window.turnstile.render(ref.current, { sitekey: siteKey })
      }
    }
    if (window.turnstile) {
      pasang()
    } else {
      let s = document.querySelector<HTMLScriptElement>(`script[src="${SRC}"]`)
      if (!s) {
        s = document.createElement('script')
        s.src = SRC
        s.async = true
        document.head.appendChild(s)
      }
      s.addEventListener('load', pasang)
    }
    return () => {
      if (widgetId !== undefined) window.turnstile?.remove(widgetId)
    }
  }, [siteKey])

  return <div ref={ref} />
}
