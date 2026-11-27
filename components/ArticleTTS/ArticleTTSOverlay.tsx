'use client'

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useBottomChrome } from '@/lib/BottomChromeContext'
import { ClevertreeAssets, ensureClevertreeAssets } from '@/components/ClevertreeChat/ClevertreeAssets'
import { togglePtChat } from '@/lib/chat/openPtChat'
import { shouldShowBrowserAiLauncher } from '@/lib/browserAi/detectBrowserAiSupport'
import { useBrowserAiSupport } from '@/lib/browserAi/useBrowserAiSupport'
import { useSiteAi } from '@/components/SiteAi/SiteAiProvider'
import type { TTSState, SubtitleMode, PiperVoice, TTSProvider } from '@/lib/hooks/useTTS'

const RATES = [0.75, 1.0, 1.25, 1.5, 2.0]

function getPiperVoiceOptionLabel (voice: PiperVoice): string {
  if (voice.name?.trim()) return voice.name.trim()
  if (voice.voice && (voice.lang || voice.language)) {
    const lang = voice.lang ?? voice.language ?? ''
    return `${voice.voice} (${lang})`
  }
  return voice.id
}

export interface ArticleTTSOverlayProps {
  ttsState: TTSState
  availableVoices: SpeechSynthesisVoice[]
  availablePiperVoices: PiperVoice[]
  onPlay: () => void
  onPause: () => void
  onStop: () => void
  onClearError: () => void
  onSeekToSentence: (sentenceIndex: number) => void
  sentences: string[]
  currentSentenceIndex: number
  onRetry?: () => void
  onSetVoice: (v: SpeechSynthesisVoice | null) => void
  onSetRate: (r: number) => void
  onSetProvider: (p: TTSProvider) => void
  onSetPiperVoiceId: (id: string) => void
  onSetPiperLang: (lang: string) => void
  onSetQuoteVoiceId: (id: string) => void
  onSetSpeakerMapInput: (input: string) => void
  onSetLangFilter: (l: string) => void
  onSetLocalOnly: (b: boolean) => void
  onSetSubtitleMode: (m: SubtitleMode) => void
  onSwitchToSpeechAndResume?: () => void
  onScrollToTop: () => void
  isScrolled: boolean
  overlayContainerClassName?: string
}

declare global {
  namespace JSX {
    interface IntrinsicElements {
      'pt-bottom-overlay': React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement> & {
          scrolled?: boolean | string
          'chat-open'?: boolean | string
          playing?: boolean | string
          session?: boolean | string
          'show-ai'?: string
          'settings-open'?: boolean | string
          'seek-max'?: string | number
          'seek-value'?: string | number
          error?: string
          busy?: boolean | string
        },
        HTMLElement
      >
    }
  }
}

export function ArticleTTSOverlay ({
  ttsState,
  availableVoices,
  availablePiperVoices,
  onPlay,
  onPause,
  onStop,
  onClearError,
  onSetVoice,
  onSetRate,
  onSetProvider,
  onSetPiperVoiceId,
  onSetPiperLang,
  onSetQuoteVoiceId,
  onSetSpeakerMapInput,
  onSetLangFilter,
  onSetLocalOnly,
  onSetSubtitleMode,
  onSwitchToSpeechAndResume,
  onScrollToTop,
  isScrolled,
  overlayContainerClassName = '',
  onSeekToSentence,
  sentences,
  currentSentenceIndex,
  onRetry,
}: ArticleTTSOverlayProps) {
  const { registerArticleTtsDock, unregisterArticleTtsDock } = useBottomChrome()
  const [expanded, setExpanded] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)
  const [assetsReady, setAssetsReady] = useState(false)
  const overlayRef = useRef<HTMLElement | null>(null)
  const support = useBrowserAiSupport()
  const showAi = shouldShowBrowserAiLauncher(support)
  const { openModal } = useSiteAi()

  useLayoutEffect(() => {
    registerArticleTtsDock()
    return () => unregisterArticleTtsDock()
  }, [registerArticleTtsDock, unregisterArticleTtsDock])

  useEffect(() => {
    ensureClevertreeAssets()
      .then(() => setAssetsReady(true))
      .catch(() => setAssetsReady(false))
  }, [])

  useEffect(() => {
    const onChange = (ev: Event) => {
      const detail = (ev as CustomEvent).detail
      setChatOpen(!!(detail && detail.open))
    }
    document.addEventListener('clevertree-chat:openchange', onChange)
    return () => document.removeEventListener('clevertree-chat:openchange', onChange)
  }, [])

  useEffect(() => {
    const el = overlayRef.current
    if (!el) return

    const onTop = () => onScrollToTop()
    const onChat = () => {
      void togglePtChat({ topicId: 0, title: 'Paradigm Threat' })
    }
    const onAi = () => openModal()
    const onPlayEv = () => {
      onScrollToTop()
      onPlay()
    }
    const onPauseEv = () => onPause()
    const onStopEv = () => onStop()
    const onSeek = (ev: Event) => {
      const idx = (ev as CustomEvent).detail?.index
      if (typeof idx === 'number') onSeekToSentence(idx)
    }
    const onSettings = (ev: Event) => {
      const open = !!(ev as CustomEvent).detail?.open
      setExpanded(open)
    }
    const onRetryEv = () => onRetry?.()
    const onDismiss = () => onClearError()

    el.addEventListener('pt-overlay:top', onTop)
    el.addEventListener('pt-overlay:chat', onChat)
    el.addEventListener('pt-overlay:ai', onAi)
    el.addEventListener('pt-overlay:play', onPlayEv)
    el.addEventListener('pt-overlay:pause', onPauseEv)
    el.addEventListener('pt-overlay:stop', onStopEv)
    el.addEventListener('pt-overlay:seek', onSeek)
    el.addEventListener('pt-overlay:settings', onSettings)
    el.addEventListener('pt-overlay:retry', onRetryEv)
    el.addEventListener('pt-overlay:dismiss-error', onDismiss)
    return () => {
      el.removeEventListener('pt-overlay:top', onTop)
      el.removeEventListener('pt-overlay:chat', onChat)
      el.removeEventListener('pt-overlay:ai', onAi)
      el.removeEventListener('pt-overlay:play', onPlayEv)
      el.removeEventListener('pt-overlay:pause', onPauseEv)
      el.removeEventListener('pt-overlay:stop', onStopEv)
      el.removeEventListener('pt-overlay:seek', onSeek)
      el.removeEventListener('pt-overlay:settings', onSettings)
      el.removeEventListener('pt-overlay:retry', onRetryEv)
      el.removeEventListener('pt-overlay:dismiss-error', onDismiss)
    }
  }, [
    assetsReady,
    onScrollToTop,
    onPlay,
    onPause,
    onStop,
    onSeekToSentence,
    onRetry,
    onClearError,
    openModal,
  ])

  const session = ttsState.sentences.length > 0
  const totalSentences = sentences.length
  const filteredVoices = availableVoices
    .filter(v => ttsState.langFilter === 'all' || v.lang.startsWith(ttsState.langFilter))
    .filter(v => !ttsState.localOnly || v.localService)
  const filteredPiperVoices = availablePiperVoices

  const boolAttrs: Record<string, string | undefined> = {
    ...(isScrolled ? { scrolled: '' } : {}),
    ...(chatOpen ? { 'chat-open': '' } : {}),
    ...(ttsState.isPlaying ? { playing: '' } : {}),
    ...(session ? { session: '' } : {}),
    ...(expanded ? { 'settings-open': '' } : {}),
    ...(ttsState.error ? { error: ttsState.error } : {}),
  }

  return (
    <>
      <ClevertreeAssets />
      <div className={overlayContainerClassName}>
        {assetsReady ? (
          // @ts-expect-error custom element
          <pt-bottom-overlay
            ref={overlayRef as React.RefObject<HTMLElement>}
            {...boolAttrs}
            show-ai={showAi ? 'true' : 'false'}
            seek-max={totalSentences > 0 ? totalSentences : 0}
            seek-value={currentSentenceIndex}
          />
        ) : null}

        {expanded && (
          <div className="fixed bottom-0 right-0 left-0 md:left-auto md:right-8 md:bottom-[5.5rem] md:max-w-md z-[2147483002] px-4 md:px-0 pointer-events-none">
            <div className="pointer-events-auto bg-slate-900/95 border border-slate-700/50 rounded-2xl shadow-2xl px-4 py-4 flex flex-wrap items-center gap-3 text-slate-100">
              <div className="flex items-center gap-1.5 bg-black/30 rounded-lg px-3 py-2">
                <span className="text-slate-400 text-[10px] uppercase font-bold">Provider</span>
                <select
                  value={ttsState.provider}
                  onChange={e => onSetProvider(e.target.value as TTSProvider)}
                  className="bg-transparent text-slate-100 text-xs outline-none cursor-pointer"
                >
                  <option value="piper" className="bg-slate-900">Piper</option>
                  <option value="webSpeech" className="bg-slate-900">Speech API</option>
                </select>
              </div>

              {ttsState.provider === 'piper' ? (
                <>
                  <div className="flex items-center gap-1.5 bg-black/30 rounded-lg px-3 py-2">
                    <span className="text-slate-400 text-[10px] uppercase font-bold">Voice</span>
                    <select
                      value={ttsState.piperVoiceId}
                      onChange={e => onSetPiperVoiceId(e.target.value)}
                      className="bg-transparent text-slate-100 text-xs outline-none cursor-pointer max-w-[140px] truncate"
                    >
                      {filteredPiperVoices.length === 0 ? (
                        <option value="" disabled className="bg-slate-900">No Piper voices available</option>
                      ) : (
                        filteredPiperVoices.map(v => (
                          <option key={v.id} value={v.id} className="bg-slate-900">{getPiperVoiceOptionLabel(v)}</option>
                        ))
                      )}
                    </select>
                  </div>
                  <div className="flex items-center gap-1.5 bg-black/30 rounded-lg px-3 py-2">
                    <span className="text-slate-400 text-[10px] uppercase font-bold">Quote</span>
                    <select
                      value={ttsState.quoteVoiceId}
                      onChange={e => onSetQuoteVoiceId(e.target.value)}
                      className="bg-transparent text-slate-100 text-xs outline-none cursor-pointer max-w-[120px] truncate"
                    >
                      <option value="" className="bg-slate-900">Narrator</option>
                      {filteredPiperVoices.map(v => (
                        <option key={v.id} value={v.id} className="bg-slate-900">{getPiperVoiceOptionLabel(v)}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center gap-2 bg-black/30 rounded-lg px-3 py-2 w-full min-w-0">
                    <span className="text-slate-400 text-[10px] uppercase font-bold shrink-0">Speakers</span>
                    <input
                      value={ttsState.speakerMapInput}
                      onChange={e => onSetSpeakerMapInput(e.target.value)}
                      placeholder="alice=en_US, bob=en_US"
                      className="bg-transparent text-slate-100 text-xs outline-none placeholder:text-slate-500 flex-1 min-w-0"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-1.5 bg-black/30 rounded-lg px-3 py-2">
                    <span className="text-slate-400 text-[10px] uppercase font-bold">Lang</span>
                    <select
                      value={ttsState.langFilter}
                      onChange={e => onSetLangFilter(e.target.value)}
                      className="bg-transparent text-slate-100 text-xs outline-none cursor-pointer"
                    >
                      {['en', 'de', 'fr', 'es', 'ja', 'zh', 'all'].map(l => (
                        <option key={l} value={l} className="bg-slate-900">{l}</option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSetLocalOnly(!ttsState.localOnly)}
                    className={`rounded-lg px-3 py-2 text-[10px] uppercase font-bold transition-colors ${ttsState.localOnly ? 'bg-indigo-600/30 text-indigo-400 border border-indigo-500/50' : 'bg-black/30 text-slate-400 border border-transparent hover:text-slate-300'}`}
                  >
                    Local only
                  </button>
                  <div className="flex items-center gap-1.5 bg-black/30 rounded-lg px-3 py-2">
                    <span className="text-slate-400 text-[10px] uppercase font-bold">Voice</span>
                    <select
                      value={ttsState.voice?.name ?? ''}
                      onChange={e => {
                        const v = availableVoices.find(v => v.name === e.target.value)
                        if (v) onSetVoice(v)
                      }}
                      className="bg-transparent text-slate-100 text-xs outline-none cursor-pointer max-w-[140px] truncate"
                    >
                      {filteredVoices.map(v => (
                        <option key={v.name} value={v.name} className="bg-slate-900">
                          {v.name.replace('Google ', '')} {v.localService ? '🏠' : '🌐'}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              <button
                type="button"
                onClick={() => onSetSubtitleMode(ttsState.subtitleMode === 'caption' ? 'scroll' : 'caption')}
                className={`rounded-lg px-3 py-2 text-[10px] uppercase font-bold transition-colors ${ttsState.subtitleMode === 'scroll' ? 'bg-indigo-600/30 text-indigo-400 border border-indigo-500/50' : 'bg-black/30 text-slate-400 border border-transparent hover:text-slate-300'}`}
              >
                {ttsState.subtitleMode === 'caption' ? 'Caption' : 'Transcript'}
              </button>

              <div className="flex items-center gap-1.5 bg-black/30 rounded-lg px-3 py-2">
                <span className="text-slate-400 text-[10px] uppercase font-bold">Speed</span>
                <select
                  value={ttsState.rate}
                  onChange={e => onSetRate(parseFloat(e.target.value))}
                  className="bg-transparent text-slate-100 text-xs outline-none cursor-pointer"
                >
                  {RATES.map(r => (
                    <option key={r} value={r} className="bg-slate-900">{r}x</option>
                  ))}
                </select>
              </div>

              {ttsState.provider === 'piper' && ttsState.piperFallbackOffer && onSwitchToSpeechAndResume ? (
                <button
                  type="button"
                  onClick={onSwitchToSpeechAndResume}
                  className="text-xs uppercase font-bold bg-indigo-600/80 hover:bg-indigo-500/90 px-2 py-1 rounded"
                >
                  Speech API &amp; Resume
                </button>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </>
  )
}
