'use client'

import React, { useEffect, useRef, useState, useCallback } from 'react'
interface FloatingDivProps extends React.HTMLAttributes<HTMLElement> {
    children: React.ReactNode
    containerTag?: React.ElementType
    className?: string
    /** When true, hide the floating Back to top button (e.g. when page has its own combined playback/scroll control) */
    hideFloatingButtons?: boolean
}

export default function FloatingDiv({
    children,
    containerTag,
    className,
    hideFloatingButtons,
    ...containerProps
}: FloatingDivProps) {
    const [isScrolling, setIsScrolling] = useState(false)
    const [activeSection, setActiveSection] = useState<string>('')
    const [headings, setHeadings] = useState<{ id: string, text: string, top: number }[]>([])
    const [containerHeight, setContainerHeight] = useState<string | number>('inherit')
    const [leftPosition, setLeftPosition] = useState<number>(0)
    const [containerWidth, setContainerWidth] = useState<number>(0)
    const refContainer = useRef<HTMLElement>(null)
    const headingsRef = useRef(headings)
    const isScrollingRef = useRef(isScrolling)
    const isFloating = isScrolling;

    useEffect(() => { headingsRef.current = headings }, [headings])
    useEffect(() => { isScrollingRef.current = isScrolling }, [isScrolling])

    const stickyTopPx = useCallback(() => {
        const raw = getComputedStyle(document.documentElement)
            .getPropertyValue('--site-sticky-top')
            .trim()
        const parsed = Number.parseFloat(raw)
        if (Number.isFinite(parsed) && parsed > 0) return parsed
        const navBottom =
            document.querySelector<HTMLElement>('[data-site-navbar]')?.getBoundingClientRect()
                .bottom ?? 0
        return navBottom > 0 ? navBottom + 8 : 120
    }, [])

    const onScroll = useCallback(() => {
        const navElm = refContainer.current
        const pinAt = stickyTopPx()
        if (navElm) {
            const { top, height, left, width } = navElm.getBoundingClientRect()
            const currentIsScrolling = isScrollingRef.current
            if (!currentIsScrolling) {
                // Float only once the in-flow box would go under the sticky header.
                if (top < pinAt) {
                    setIsScrolling(true)
                    setContainerHeight(height)
                    setLeftPosition(left)
                    setContainerWidth(width)
                }
            } else {
                if (top > pinAt) {
                    setIsScrolling(false)
                    setContainerHeight('inherit')
                }
            }
        }

        // Track active section
        const currentHeadings = headingsRef.current
        if (currentHeadings.length > 0) {
            const scrollPos = window.scrollY + pinAt
            let currentAction = ''
            for (let i = currentHeadings.length - 1; i >= 0; i--) {
                if (scrollPos >= currentHeadings[i].top) {
                    currentAction = currentHeadings[i].text
                    break
                }
            }
            setActiveSection(currentAction)
        }
    }, [stickyTopPx])

    const updateHeadings = useCallback(() => {
        // Only select headings from the main content article, not from other articles (like search results, carousels, etc.)
        const mainArticle = document.querySelector('main article')
        if (!mainArticle) {
            setHeadings([])
            return
        }
        const articleHeadings = Array.from(mainArticle.querySelectorAll('h1, h2, h3, h4'))
        const headingData = articleHeadings.map(h => ({
            id: h.id,
            text: (h as HTMLElement).innerText,
            top: h.getBoundingClientRect().top + window.scrollY
        })).filter(h => h.id)
        setHeadings(headingData)
    }, [setHeadings])

    function scrollToTop() {
        window.scroll({
            top: 0,
            left: 0,
            behavior: 'smooth'
        })
        if (window.location.hash) {
            window.history.pushState({}, document.title, window.location.pathname)
        }
    }

    useEffect(() => {
        const mainScroll = document.getElementById('site-main-scroll')
        window.addEventListener('scroll', onScroll, { passive: true })
        // Page may scroll on window (#site-main-scroll overflow without a
        // constrained height) or inside #site-main-scroll when it is the port.
        mainScroll?.addEventListener('scroll', onScroll, { passive: true })
        queueMicrotask(() => onScroll())

        // Initial headings update
        queueMicrotask(() => updateHeadings())

        // Update headings on content changes (simplified)
        const observer = new MutationObserver(updateHeadings)
        const mainArticle = document.querySelector('main article')
        if (mainArticle) {
            observer.observe(mainArticle, { childList: true, subtree: true })
        }

        return () => {
            window.removeEventListener('scroll', onScroll)
            mainScroll?.removeEventListener('scroll', onScroll)
            observer.disconnect()
        }
    }, [onScroll, updateHeadings])

    const Container = containerTag || 'div'

    return (
        <Container
            {...containerProps}
            className={`${className}`}
            style={{ height: containerHeight }}
            ref={refContainer}
        >
            <div
                className={(isFloating ? 'fixed z-50 animate-in fade-in slide-in-from-top-4 duration-300' : '')}
                style={
                    isFloating
                        ? {
                              top: 'var(--site-sticky-top, 7.5rem)',
                              left: `${leftPosition}px`,
                              width: `${containerWidth}px`,
                          }
                        : undefined
                }
            >
                {children}
            </div>

            {!hideFloatingButtons && (
            <div className={`fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2 transition-all duration-300 ${!isFloating ? 'translate-y-20 opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'}`}>
                {activeSection && (
                    <div className="bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm border border-slate-200 dark:border-slate-700 px-3 py-1.5 rounded-lg shadow-lg text-sm font-medium mb-1 max-w-[200px] truncate">
                        {activeSection}
                    </div>
                )}
                <button
                    className="bg-slate-800 dark:bg-slate-100 text-white dark:text-slate-900 px-4 py-2 rounded-full shadow-lg hover:scale-105 active:scale-95 transition-all text-sm font-bold"
                    onClick={scrollToTop}
                >
                    Back to top
                </button>
            </div>
            )}
        </Container>
    )
}
