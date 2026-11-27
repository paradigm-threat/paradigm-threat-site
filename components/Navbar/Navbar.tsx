'use client'

import React, { useState, useEffect, memo, useRef, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu, X, Search, Home, MessageSquare, Video, Film, Clock, Heart, Rss, Server } from 'lucide-react'
import { ThemeToggle, FontToggle, DynamicNav, DynamicIndex } from '@/components'
import { FeelingLuckyButton } from '@/components/FeelingLucky/FeelingLuckyButton'
import { ResumeInvestigationPanel } from '@/components/ResumeInvestigationPanel'
import {
    remoteRelay,
    RELAY_REPO_NAMES_LABEL,
    type RelayPairOption,
} from '@/lib/remoteRelayStore'
import { productionBannerHref } from '@/lib/crossClientBannerHref'
import {
    SITE_CHROME_NAV,
    isSiteChromeNavActive,
    productionSiteHref,
} from '@/lib/siteChromeNav'

interface NavbarProps {
    fileList: any
}

/** Full wordmark; served with static files. */
const HEADER_WORDMARK_SRC = '/site/header.png'
/** Triangle mark only (same graphic as favicon) — avoids clash with menu below ~350px. */
const HEADER_MARK_SRC = '/site/favicon.svg'

function relayStatusDotClass(opt: RelayPairOption): string {
    if (opt.live) {
        return opt.isActive
            ? 'bg-emerald-400 shadow-[0_0_6px_1px_rgba(52,211,153,0.85)]'
            : 'bg-emerald-500'
    }
    if (opt.filesOk || opt.timelineOk) {
        return 'bg-amber-500'
    }
    return 'bg-slate-400 dark:bg-slate-600'
}

function RelayServerSelector() {
    const [menuOpen, setMenuOpen] = useState(false)
    const wrapRef = useRef<HTMLDivElement>(null)

    const activeIdx = useSyncExternalStore(
        (cb) => remoteRelay.subscribe(cb),
        () => remoteRelay.getActivePairIndex(),
        () => remoteRelay.getActivePairIndex(),
    )

    const optionsKey = useSyncExternalStore(
        (cb) => remoteRelay.subscribe(cb),
        () => remoteRelay.getRelayPairOptionsKey(),
        () => remoteRelay.getRelayPairOptionsKey(),
    )
    const options = remoteRelay.getRelayPairOptions()

    useEffect(() => {
        if (!menuOpen) return undefined
        const onDoc = (e: MouseEvent) => {
            if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
                setMenuOpen(false)
            }
        }
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setMenuOpen(false)
        }
        document.addEventListener('mousedown', onDoc)
        document.addEventListener('keydown', onKey)
        return () => {
            document.removeEventListener('mousedown', onDoc)
            document.removeEventListener('keydown', onKey)
        }
    }, [menuOpen])

    if (options.length <= 1) return null

    const current = options.find((o) => o.idx === activeIdx) ?? options[0]!
    const currentTitle = current.live
        ? `${current.serverHost} (${current.latencyMs}ms)`
        : current.serverHost

    return (
        <div ref={wrapRef} className="relative">
            <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                className="p-2 rounded-full hover:bg-black/10 dark:hover:bg-white/10 transition-colors w-9 h-9 flex items-center justify-center text-slate-600 dark:text-slate-400"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                aria-label="Relay server menu"
                title={`Relay server — ${currentTitle}`}
            >
                <Server size={18} strokeWidth={1.75} aria-hidden />
            </button>
            {menuOpen && (
                <div
                    role="menu"
                    className="absolute right-0 top-full mt-1 z-[120] min-w-[min(calc(100vw-2rem),18rem)] max-w-[min(calc(100vw-2rem),28rem)] rounded-lg border border-slate-200 bg-white py-1 shadow-lg dark:border-slate-700 dark:bg-slate-800"
                >
                    <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-700">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Relay server
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                            {RELAY_REPO_NAMES_LABEL}
                        </div>
                    </div>
                    {options.map((opt) => (
                        <button
                            key={`${opt.idx}-${optionsKey}`}
                            type="button"
                            role="menuitem"
                            onClick={() => {
                                remoteRelay.setActivePairIndex(opt.idx)
                                setMenuOpen(false)
                            }}
                            className={`flex w-full items-center gap-2 px-3 py-2.5 text-left hover:bg-slate-100 dark:hover:bg-slate-700 ${opt.isActive ? 'bg-slate-50 dark:bg-slate-900/60' : ''
                                }`}
                        >
                            <span
                                className={`h-2 w-2 shrink-0 rounded-full ${relayStatusDotClass(opt)}`}
                                aria-hidden
                                title={opt.live ? 'Live' : opt.filesOk || opt.timelineOk ? 'Partial' : 'Offline'}
                            />
                            <span className="w-11 shrink-0 text-right font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                                {opt.latencyMs != null ? `${opt.latencyMs}ms` : '—'}
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="break-all font-semibold text-sm text-slate-800 dark:text-slate-100">
                                    {opt.serverHost}
                                </span>
                                <span className="ml-1.5 text-[11px] font-normal text-slate-500 dark:text-slate-400">
                                    {opt.statsLabel}
                                </span>
                            </span>
                        </button>
                    ))}
                </div>
            )}
        </div>
    )
}

const STICKY_TOP_VAR = '--site-sticky-top'

const Navbar = memo(function Navbar({ fileList }: NavbarProps) {
    const [isOpen, setIsOpen] = useState(false)
    const headerRef = useRef<HTMLElement>(null)
    const pathname = usePathname()
    const hostname = useSyncExternalStore(
        () => () => {},
        () => (typeof window !== 'undefined' ? window.location.hostname : ''),
        () => '',
    )

    // Close menu when path changes
    useEffect(() => {
        queueMicrotask(() => setIsOpen(false))
    }, [pathname])

    // Publish sticky offset for TOC / directory (header bar + migration banner).
    useEffect(() => {
        const el = headerRef.current
        if (!el) return undefined
        const apply = () => {
            const h = Math.ceil(el.getBoundingClientRect().height)
            document.documentElement.style.setProperty(STICKY_TOP_VAR, `${h + 8}px`)
        }
        apply()
        const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(apply) : null
        ro?.observe(el)
        window.addEventListener('resize', apply)
        return () => {
            ro?.disconnect()
            window.removeEventListener('resize', apply)
            document.documentElement.style.removeProperty(STICKY_TOP_VAR)
        }
    }, [])

    // Absolute origins: timeline/chat subdomains redirect `/` → feature path, so relative
    // Home would loop. Search stays on the Vercel archive; Home → apex; Timeline/Chat → subdomains.
    const navLinks = [
        { href: SITE_CHROME_NAV.search, label: 'Search', icon: Search },
        { href: SITE_CHROME_NAV.home, label: 'Home', icon: Home },
        { href: SITE_CHROME_NAV.timeline, label: 'Timeline', icon: Clock },
        { href: SITE_CHROME_NAV.chat, label: 'Chat', icon: MessageSquare },
        { href: SITE_CHROME_NAV.substack, label: 'Substack', icon: Rss, external: true },
        { href: SITE_CHROME_NAV.movies, label: 'Movies', icon: Film, external: true },
        { href: SITE_CHROME_NAV.videos, label: 'Videos', icon: Video, external: true },
        { href: SITE_CHROME_NAV.donate, label: 'Donate', icon: Heart, external: true },
    ]

    const linkActive = (href: string) => isSiteChromeNavActive(href, pathname, hostname)

    return (
        <header
            ref={headerRef}
            data-site-navbar
            className="sticky top-0 z-[100] w-full border-b border-slate-200 bg-slate-100/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95"
        >
            <div className="max-w-7xl mx-auto px-4">
                <div className="flex min-w-0 w-full items-center gap-2 h-16 md:h-20">
                    <div className="flex min-w-0 flex-1 items-center gap-3 xl:gap-6">
                        <Link
                            href={productionSiteHref('/')}
                            className="hover:opacity-80 transition-opacity shrink-0"
                        >
                            {/* Single <img> via <picture> — avoids preloading both wordmark and mark on every page. */}
                            <picture>
                                <source media="(max-width: 350px)" srcSet={HEADER_MARK_SRC} />
                                <img
                                    src={HEADER_WORDMARK_SRC}
                                    alt="Paradigm Threat"
                                    width={1146}
                                    height={163}
                                    fetchPriority="high"
                                    decoding="async"
                                    className="h-10 w-auto md:h-14 max-[350px]:h-10 max-[350px]:w-10 max-[350px]:object-contain"
                                />
                            </picture>
                        </Link>

                        {/*
                          Compact icon rail from lg→xl; labeled links only at xl+.
                          Avoids Videos/Donate/Font(Ag)/Theme colliding in the mid-desktop band.
                        */}
                        <nav
                            aria-label="Primary"
                            className="hidden min-w-0 flex-1 items-center gap-0.5 overflow-x-auto overscroll-x-contain [-ms-overflow-style:none] [scrollbar-width:none] lg:flex xl:flex-none [&::-webkit-scrollbar]:hidden"
                        >
                            {navLinks.map((link) => (
                                <Link
                                    key={link.href}
                                    href={link.href}
                                    target={link.external ? '_blank' : undefined}
                                    rel={link.external ? 'noopener noreferrer' : undefined}
                                    title={link.label}
                                    className={`shrink-0 rounded-lg text-sm font-medium transition-colors inline-flex items-center justify-center gap-2 px-2.5 py-2 xl:px-3 ${linkActive(link.href)
                                        ? 'bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white'
                                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/50 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-white'
                                        }`}
                                >
                                    <link.icon size={18} className="shrink-0" aria-hidden />
                                    <span className="sr-only xl:not-sr-only xl:inline">{link.label}</span>
                                </Link>
                            ))}
                        </nav>
                    </div>

                    <div className="relative z-10 flex shrink-0 items-center gap-1 sm:gap-1.5">
                        <div className="hidden items-center gap-1 sm:gap-1.5 lg:flex">
                            <RelayServerSelector />
                            <FontToggle />
                            <ThemeToggle />
                        </div>

                        {/* Mobile / tablet menu — keep until labeled desktop nav fits */}
                        <button
                            onClick={() => setIsOpen(!isOpen)}
                            className="xl:hidden p-2 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors shrink-0"
                            aria-label="Toggle menu"
                        >
                            {isOpen ? <X size={24} /> : <Menu size={24} />}
                        </button>
                    </div>
                </div>
            </div>

            <a
                href={productionBannerHref(pathname || '/')}
                data-relay-migration-banner
                className="block w-full border-t border-amber-700/25 bg-amber-100 px-4 py-2 text-center text-sm font-medium text-amber-950 transition-colors hover:bg-amber-200 dark:border-amber-400/20 dark:bg-amber-950/80 dark:text-amber-50 dark:hover:bg-amber-900/90"
            >
                <span className="inline-flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5">
                    <span>
                        You&apos;re on the legacy Next.js archive — production corpus is on Relay
                    </span>
                    <span className="underline underline-offset-2" aria-hidden="true">
                        paradigmthreat.net →
                    </span>
                </span>
            </a>

            {/* Mobile Navigation Dropdown */}
            {isOpen && (
                <div className="absolute left-0 right-0 top-full z-10 max-h-[80vh] overflow-y-auto border-b border-slate-200 bg-slate-100 shadow-xl animate-in slide-in-from-top-4 duration-200 dark:border-slate-800 dark:bg-slate-900 xl:hidden">
                    <nav className="flex flex-col p-4 gap-4">
                        <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                Display
                            </span>
                            <div className="flex shrink-0 items-center gap-1.5">
                                <RelayServerSelector />
                                <FontToggle />
                                <ThemeToggle />
                            </div>
                        </div>

                        <div className="flex flex-col gap-2">
                            {navLinks.map((link) => (
                                <Link
                                    key={link.href}
                                    href={link.href}
                                    target={link.external ? '_blank' : undefined}
                                    rel={link.external ? 'noopener noreferrer' : undefined}
                                    className={`px-4 py-3 rounded-xl text-base font-medium flex items-center gap-3 transition-colors ${linkActive(link.href)
                                        ? 'bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white'
                                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/50 dark:hover:bg-slate-800/50'
                                        }`}
                                >
                                    <link.icon size={20} />
                                    {link.label}
                                </Link>
                            ))}
                        </div>

                        <DynamicIndex
                            mode="menu"
                            onAfterNavigate={() => setIsOpen(false)}
                        />

                        <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
                            <nav aria-label="Site directory" className="contents">
                                <div className="px-4 py-2 text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                                    Directory
                                </div>
                                <DynamicNav directory={fileList} className="flex flex-col" />
                            </nav>
                            <div className="px-4 mt-3 space-y-3">
                                <ResumeInvestigationPanel />
                                <FeelingLuckyButton />
                            </div>
                        </div>
                    </nav>
                </div>
            )}
        </header>
    )
})

export default Navbar;
