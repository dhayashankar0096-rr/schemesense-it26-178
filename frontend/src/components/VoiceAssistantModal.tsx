import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  ExternalLink,
  Globe2,
  Loader2,
  Mic,
  MicOff,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import type { VoiceConverseResponse } from '../types'
import { api } from '../lib/api'
import { useLanguage } from '../lib/i18n'

interface Props {
  open: boolean
  profile: Record<string, any>
  initialSchemeSlug?: string | null
  initialSchemeName?: string | null
  autoPrompt?: string | null
  onClose: () => void
  onOpenSchemeBySlug: (slug: string) => void
}

export const VoiceAssistantModal: React.FC<Props> = ({
  open,
  profile,
  initialSchemeSlug,
  initialSchemeName,
  autoPrompt,
  onClose,
  onOpenSchemeBySlug,
}) => {
  const { languages, currentLang, setLangCode, t } = useLanguage()

  const [listening, setListening] = useState(false)
  const [interimText, setInterimText] = useState('')
  const [inputText, setInputText] = useState('')
  const [thinking, setThinking] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [autoSpeak, setAutoSpeak] = useState(true)
  const [speed, setSpeed] = useState<0.85 | 1 | 1.25>(1)
  const [voiceError, setVoiceError] = useState<string | null>(null)
  const [turns, setTurns] = useState<VoiceConverseResponse[]>([])

  const recognitionRef = useRef<any>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const autoFiredRef = useRef<string | null>(null)

  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.currentTime = 0
      audioRef.current = null
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
    setSpeaking(false)
  }, [])

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop()
      } catch {}
      recognitionRef.current = null
    }
    setListening(false)
    setInterimText('')
  }, [])

  // Natural TTS playback: backend MP3 stream first, seamless browser speechSynthesis fallback
  const speakText = useCallback(
    async (text: string, langCode: string, ttsCode: string, speechCode: string) => {
      stopAudio()
      if (!text.trim()) return
      setSpeaking(true)

      const fallbackBrowserTTS = () => {
        if (!('speechSynthesis' in window)) {
          setSpeaking(false)
          return
        }
        window.speechSynthesis.cancel()
        const utt = new SpeechSynthesisUtterance(text.slice(0, 1200))
        utt.lang = speechCode
        utt.rate = speed
        const voices = window.speechSynthesis.getVoices()
        const match =
          voices.find((v) => v.lang.toLowerCase() === speechCode.toLowerCase()) ||
          voices.find((v) => v.lang.toLowerCase().startsWith(langCode.toLowerCase())) ||
          voices.find((v) => v.lang.toLowerCase().startsWith(ttsCode.toLowerCase()))
        if (match) utt.voice = match
        utt.onend = () => setSpeaking(false)
        utt.onerror = () => setSpeaking(false)
        window.speechSynthesis.speak(utt)
      }

      try {
        const url = api.getVoiceTTSUrl(text, langCode)
        const resp = await fetch(url)
        if (!resp.ok) {
          fallbackBrowserTTS()
          return
        }
        const blob = await resp.blob()
        const objUrl = URL.createObjectURL(blob)
        const audio = new Audio(objUrl)
        audio.playbackRate = speed
        audioRef.current = audio
        audio.onended = () => {
          setSpeaking(false)
          URL.revokeObjectURL(objUrl)
        }
        audio.onerror = () => {
          URL.revokeObjectURL(objUrl)
          fallbackBrowserTTS()
        }
        await audio.play()
      } catch {
        fallbackBrowserTTS()
      }
    },
    [speed, stopAudio]
  )

  const handleAsk = useCallback(
    async (queryText: string, schemeOverride?: string | null) => {
      const q = queryText.trim()
      if (!q || thinking) return
      stopAudio()
      setVoiceError(null)
      setThinking(true)
      setInputText('')

      try {
        const res = await api.voiceConverse({
          text: q,
          language: currentLang.code,
          profile,
          scheme_slug: schemeOverride ?? undefined,
        })
        setTurns((prev) => [res, ...prev])
        if (autoSpeak) {
          speakText(res.spoken_text, res.language, res.tts_code, res.speech_code)
        }
      } catch {
        setVoiceError('Could not connect to the Voice AI server. Check your internet connection or try again.')
      } finally {
        setThinking(false)
      }
    },
    [autoSpeak, currentLang.code, profile, speakText, stopAudio, thinking]
  )

  // Auto-trigger when opened from a specific scheme's "Listen in Voice AI" button
  useEffect(() => {
    if (!open) {
      stopAudio()
      stopListening()
      autoFiredRef.current = null
      return
    }
    if (autoPrompt && autoFiredRef.current !== `${currentLang.code}:${initialSchemeSlug}:${autoPrompt}`) {
      autoFiredRef.current = `${currentLang.code}:${initialSchemeSlug}:${autoPrompt}`
      handleAsk(autoPrompt, initialSchemeSlug)
    }
  }, [open, autoPrompt, initialSchemeSlug, currentLang.code, handleAsk, stopAudio, stopListening])

  const startListening = () => {
    stopAudio()
    setVoiceError(null)
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SpeechRec) {
      setVoiceError(
        'Voice microphone input works best in Google Chrome or Edge on HTTPS. You can type your question below and still hear spoken voice replies!'
      )
      return
    }

    try {
      const rec = new SpeechRec()
      rec.lang = currentLang.speech_code
      rec.interimResults = true
      rec.maxAlternatives = 1
      rec.continuous = false

      let finalTranscript = ''
      rec.onresult = (event: any) => {
        let interim = ''
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const piece = event.results[i][0].transcript
          if (event.results[i].isFinal) finalTranscript += piece + ' '
          else interim += piece
        }
        setInterimText((finalTranscript + interim).trim())
      }
      rec.onerror = (ev: any) => {
        setListening(false)
        if (ev.error === 'not-allowed') {
          setVoiceError('Microphone permission denied. Allow microphone access in browser settings (requires HTTPS on mobile).')
        } else if (ev.error !== 'no-speech') {
          setVoiceError(`Speech error: ${ev.error}. Try speaking again or type your question.`)
        }
      }
      rec.onend = () => {
        setListening(false)
        const text = finalTranscript.trim()
        setInterimText('')
        if (text) handleAsk(text, initialSchemeSlug)
      }

      recognitionRef.current = rec
      setListening(true)
      rec.start()
    } catch {
      setListening(false)
      setVoiceError('Could not start microphone. Try typing your question below.')
    }
  }

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/70 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="AI Voice Scheme Assistant"
    >
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative z-10 w-full sm:max-w-3xl bg-[#F8F7F4] rounded-t-3xl sm:rounded-3xl shadow-2xl h-[93vh] sm:h-[88vh] flex flex-col overflow-hidden">
        <div className="h-1 w-full tricolor-bar shrink-0" />

        {/* Header */}
        <header className="px-4 sm:px-6 py-3.5 bg-[#0B1220] text-white flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-sky-500 flex items-center justify-center shrink-0">
              <Sparkles className="w-4.5 h-4.5 text-white" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-extrabold text-sm sm:text-base truncate">
                {t('voice_modal_title')}
              </h2>
              <p className="text-[10.5px] text-slate-300 truncate">
                {initialSchemeName
                  ? `Explaining: ${initialSchemeName}`
                  : `${currentLang.native_name} (${currentLang.speech_code}) · Detailed Voice Guide`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Inline Language Switcher inside Voice Studio */}
            <div className="relative flex items-center">
              <Globe2 className="w-3.5 h-3.5 text-sky-300 absolute left-2 pointer-events-none" />
              <select
                value={currentLang.code}
                onChange={(e) => {
                  stopAudio()
                  setLangCode(e.target.value)
                }}
                className="pl-7 pr-2 py-1.5 rounded-xl bg-white/10 border border-white/20 text-white text-[11px] font-semibold focus:outline-none max-w-[120px] sm:max-w-[155px]"
              >
                {languages.map((l) => (
                  <option key={l.code} value={l.code} className="text-slate-900">
                    {l.native_name} ({l.name})
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white"
              aria-label="Close voice assistant"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Playback Controls Bar */}
        <div className="px-4 sm:px-6 py-2 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setAutoSpeak((v) => !v)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border font-semibold ${
                autoSpeak
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-slate-100 text-slate-600 border-slate-200'
              }`}
            >
              {autoSpeak ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              {t('voice_auto_speak')}
            </button>

            <div className="flex items-center gap-0.5 bg-slate-100 rounded-full p-0.5">
              {([0.85, 1, 1.25] as const).map((sp) => (
                <button
                  key={sp}
                  onClick={() => {
                    setSpeed(sp)
                    if (audioRef.current) audioRef.current.playbackRate = sp
                  }}
                  className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold tabular-nums ${
                    speed === sp ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                  }`}
                >
                  {sp}×
                </button>
              ))}
            </div>
          </div>

          {speaking && (
            <button
              onClick={stopAudio}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-rose-600 text-white font-bold text-[11px]"
            >
              <Square className="w-3 h-3 fill-white" />
              {t('voice_stop')}
            </button>
          )}
        </div>

        {/* Conversation Body */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-4">
          {voiceError && (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3 flex items-start gap-2 text-xs text-amber-900">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{voiceError}</span>
            </div>
          )}

          {thinking && (
            <div className="rounded-2xl bg-white border border-slate-200 p-5 flex items-center gap-3 shadow-card">
              <Loader2 className="w-6 h-6 animate-spin text-blue-600 shrink-0" />
              <div>
                <p className="font-display font-bold text-sm text-slate-900">{t('voice_thinking')}</p>
                <p className="text-xs text-slate-500">Checking eligibility, funds, documents, steps &amp; helpline…</p>
              </div>
            </div>
          )}

          {/* Empty / Welcome Studio */}
          {turns.length === 0 && !thinking && (
            <div className="text-center py-4 sm:py-6 space-y-4">
              <div className="inline-flex flex-col items-center">
                <button
                  onClick={listening ? stopListening : startListening}
                  className={`relative w-20 h-20 rounded-full flex items-center justify-center text-white shadow-xl transition-transform hover:scale-105 ${
                    listening
                      ? 'bg-rose-600 animate-pulse ring-8 ring-rose-500/25'
                      : 'bg-gradient-to-br from-blue-600 via-indigo-600 to-emerald-600'
                  }`}
                  aria-label={listening ? 'Stop listening' : 'Start speaking'}
                >
                  {listening ? <MicOff className="w-8 h-8" /> : <Mic className="w-8 h-8" />}
                </button>
                <p className="mt-3 font-display font-bold text-sm text-slate-900">
                  {listening ? t('voice_listening') : `${t('voice_tap_speak')} ${currentLang.native_name}`}
                </p>
                {interimText && (
                  <p className="mt-2 px-4 py-2 rounded-xl bg-white border border-blue-200 text-xs font-medium text-blue-800 max-w-md">
                    “{interimText}”
                  </p>
                )}
              </div>

              <div className="max-w-xl mx-auto text-left space-y-2 pt-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 text-center">
                  Tap a sample question in {currentLang.name}:
                </p>
                {currentLang.sample_prompts.map((sp) => (
                  <button
                    key={sp}
                    onClick={() => handleAsk(sp, initialSchemeSlug)}
                    className="w-full text-left px-4 py-3 rounded-2xl bg-white border border-slate-200 hover:border-blue-400 text-xs sm:text-sm text-slate-800 shadow-sm transition-colors"
                  >
                    “{sp}”
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Voice Response Turns */}
          {turns.map((turn, idx) => (
            <div key={idx} className="rounded-3xl bg-white border border-slate-200 shadow-card p-4 sm:p-5 space-y-4">
              {/* User Question Echo */}
              <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    You asked ({turn.language_name})
                  </span>
                  <p className="text-sm font-semibold text-slate-900 mt-0.5 leading-snug">
                    “{turn.query_original}”
                  </p>
                </div>
                <button
                  onClick={() => speakText(turn.spoken_text, turn.language, turn.tts_code, turn.speech_code)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#0B1220] text-white text-[11px] font-bold shrink-0 hover:bg-slate-800"
                >
                  <RotateCcw className="w-3 h-3" />
                  {t('voice_replay')}
                </button>
              </div>

              {/* Spoken Headline */}
              <div className="rounded-2xl bg-gradient-to-r from-blue-50 via-white to-emerald-50 border border-slate-200 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display font-extrabold text-base text-slate-900">{turn.headline}</h3>
                  {!turn.translated_output && turn.language !== 'en' && (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                      English fallback (offline)
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-700 mt-1.5 leading-relaxed">{turn.spoken_text}</p>
              </div>

              {/* Detailed 5-Pillar Structured Sections */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {turn.sections.map((sec) => (
                  <div key={sec.key} className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 flex flex-col justify-between gap-2">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-display font-bold text-xs text-slate-900">{sec.title}</span>
                        <button
                          onClick={() => speakText(`${sec.title}. ${sec.body}`, turn.language, turn.tts_code, turn.speech_code)}
                          className="p-1 rounded-lg bg-white border border-slate-200 text-blue-600 hover:bg-blue-50 shrink-0"
                          title={`Listen to ${sec.title}`}
                        >
                          <Play className="w-3 h-3 fill-current" />
                        </button>
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">{sec.body}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Related Schemes Actions */}
              {turn.related_schemes?.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {turn.related_schemes.map((rs) => (
                    <div
                      key={rs.slug}
                      className="inline-flex items-center gap-2 rounded-xl bg-slate-100 border border-slate-200 px-3 py-1.5 text-xs"
                    >
                      <button
                        onClick={() => {
                          onClose()
                          onOpenSchemeBySlug(rs.slug)
                        }}
                        className="font-bold text-slate-900 hover:text-blue-700"
                      >
                        {rs.short_name} ({rs.match_score}%)
                      </button>
                      <a
                        href={rs.official_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:text-blue-800"
                        title="Open official portal"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Bottom Voice + Text Input Bar */}
        <footer className="px-4 sm:px-6 py-3 bg-white border-t border-slate-200 shrink-0 pb-safe">
          {interimText && turns.length > 0 && (
            <p className="mb-2 text-xs text-blue-700 font-medium truncate">🎤 {interimText}</p>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              handleAsk(inputText, initialSchemeSlug)
            }}
            className="flex items-center gap-2"
          >
            <button
              type="button"
              onClick={listening ? stopListening : startListening}
              className={`w-12 h-12 rounded-2xl flex items-center justify-center text-white shrink-0 transition-all shadow-md ${
                listening
                  ? 'bg-rose-600 animate-pulse ring-4 ring-rose-500/25'
                  : 'bg-gradient-to-br from-blue-600 to-emerald-600 hover:opacity-95'
              }`}
              aria-label={listening ? 'Stop microphone' : 'Speak question'}
            >
              {listening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>

            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={t('voice_placeholder')}
              className="flex-1 min-w-0 rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/25 min-h-[48px]"
            />

            <button
              type="submit"
              disabled={!inputText.trim() || thinking}
              className="px-4 h-12 rounded-2xl bg-[#0B1220] text-white font-bold text-xs sm:text-sm flex items-center gap-1.5 disabled:opacity-40 shrink-0"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">{t('voice_send')}</span>
            </button>
          </form>
        </footer>
      </div>
    </div>
  )
}
