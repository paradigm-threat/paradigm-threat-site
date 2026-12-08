'use client'

/**
 * Load the single Clevertree room + PT overlay SoT from clevertree.chat CDN.
 */
import { useEffect, useState } from 'react'

const BASE = 'https://api.clevertree.chat'
const SCRIPTS = [
  `${BASE}/fronts/room/context-tags.js`,
  `${BASE}/fronts/room/channel-route.js`,
  `${BASE}/fronts/room/stream-playback.js`,
  `${BASE}/fronts/room/media-controller.js`,
  `${BASE}/fronts/room/ct-builtins.js`,
  `${BASE}/fronts/room/clevertree-room.js?v=chatif2`,
  `${BASE}/fronts/room/chat-launcher.js?v=chatif2`,
  `${BASE}/fronts/room/clevertree-ces.js`,
  `${BASE}/fronts/site-chrome/pt-bottom-overlay.js`,
] as const

const STYLES = [
  `${BASE}/fronts/room/tokens.css`,
  `${BASE}/fronts/room/clevertree-room.css?v=chatif2`,
  `${BASE}/fronts/site-chrome/pt-bottom-overlay.css`,
] as const

function loadCss (href: string) {
  if (document.querySelector(`link[data-ct-asset="${href}"]`)) return
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = href
  link.setAttribute('data-ct-asset', href)
  document.head.appendChild(link)
}

function loadScript (src: string): Promise<void> {
  const existing = document.querySelector(`script[data-ct-asset="${src}"]`) as HTMLScriptElement | null
  if (existing) {
    if (existing.dataset.loaded === '1') return Promise.resolve()
    return new Promise((resolve, reject) => {
      existing.addEventListener('load', () => resolve(), { once: true })
      existing.addEventListener('error', () => reject(new Error(src)), { once: true })
    })
  }
  return new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = src
    s.async = false
    s.setAttribute('data-ct-asset', src)
    s.onload = () => {
      s.dataset.loaded = '1'
      resolve()
    }
    s.onerror = () => reject(new Error(`Failed ${src}`))
    document.head.appendChild(s)
  })
}

let loadPromise: Promise<void> | null = null

export function ensureClevertreeAssets (): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve()
  if (!loadPromise) {
    for (const href of STYLES) loadCss(href)
    loadPromise = SCRIPTS.reduce(
      (p, src) => p.then(() => loadScript(src)),
      Promise.resolve(),
    )
  }
  return loadPromise
}

export function ClevertreeAssets () {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    let cancelled = false
    ensureClevertreeAssets()
      .then(() => {
        if (!cancelled) setReady(true)
      })
      .catch((err) => {
        console.warn('[clevertree] assets', err)
      })
    return () => {
      cancelled = true
    }
  }, [])
  return (
    <span
      className="sr-only"
      data-clevertree-assets={ready ? 'ready' : 'loading'}
      aria-hidden="true"
    />
  )
}

declare global {
  interface Window {
    ClevertreeChatLauncher?: {
      open: (opts?: Record<string, unknown>) => void
      close: () => void
      toggle: (opts?: Record<string, unknown>) => void
      isOpen?: () => boolean
      mountButton: (
        el: Element | null,
        opts?: Record<string, unknown>,
      ) => {
        open: (o?: Record<string, unknown>) => void
        close: () => void
        toggle: (o?: Record<string, unknown>) => void
        setOptions: (o?: Record<string, unknown>) => void
      }
    }
  }
}
