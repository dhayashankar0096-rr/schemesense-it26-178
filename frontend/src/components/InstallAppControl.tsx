import React, { useEffect, useState } from 'react'
import {
  CheckCircle2,
  Download,
  Laptop,
  Lock,
  MoreVertical,
  Share,
  ShieldAlert,
  Smartphone,
  X,
} from 'lucide-react'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [isInstalled, setIsInstalled] = useState(false)
  const [isIOS, setIsIOS] = useState(false)
  const [isSecure, setIsSecure] = useState(true)

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true
    setIsInstalled(standalone)
    setIsIOS(/iphone|ipad|ipod/i.test(window.navigator.userAgent))
    setIsSecure(window.isSecureContext || location.hostname === 'localhost' || location.hostname === '127.0.0.1')

    const onBeforeInstall = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
    }
    const onAppInstalled = () => {
      setIsInstalled(true)
      setDeferredPrompt(null)
    }

    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    window.addEventListener('appinstalled', onAppInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
      window.removeEventListener('appinstalled', onAppInstalled)
    }
  }, [])

  const triggerInstall = async (): Promise<'accepted' | 'dismissed' | 'manual'> => {
    if (!deferredPrompt) return 'manual'
    await deferredPrompt.prompt()
    const choice = await deferredPrompt.userChoice
    if (choice.outcome === 'accepted') {
      setDeferredPrompt(null)
      setIsInstalled(true)
    }
    return choice.outcome
  }

  return {
    canNativeInstall: Boolean(deferredPrompt),
    isInstalled,
    isIOS,
    isSecure,
    triggerInstall,
  }
}

interface ModalProps {
  open: boolean
  isIOS: boolean
  isSecure: boolean
  canNativeInstall: boolean
  isInstalled: boolean
  onClose: () => void
  onInstallClick: () => void
}

export const InstallGuideModal: React.FC<ModalProps> = ({
  open,
  isIOS,
  isSecure,
  canNativeInstall,
  isInstalled,
  onClose,
  onInstallClick,
}) => {
  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Install SchemeSense App"
    >
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative z-10 w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-2xl pb-safe">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <img
              src="/icons/icon-192.png"
              alt="SchemeSense"
              className="w-12 h-12 rounded-2xl shadow-sm"
            />
            <div>
              <h2 className="font-display font-extrabold text-base text-slate-900">
                Install SchemeSense App
              </h2>
              <p className="text-xs text-slate-500">Works like a native app on phone &amp; laptop</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        {isInstalled ? (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-center gap-3 text-sm text-emerald-900 font-semibold">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            SchemeSense is already installed on this device!
          </div>
        ) : (
          <div className="space-y-3">
            {!isSecure && (
              <div className="rounded-2xl bg-amber-50 border border-amber-300 p-3.5 flex items-start gap-2.5 text-xs text-amber-900">
                <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <strong>You are viewing an HTTP LAN address.</strong> Chrome shows “Connection is not secure” and disables app install on plain HTTP. Open our live <strong>HTTPS</strong> site URL to install with one tap and no security warning.
                </div>
              </div>
            )}

            {canNativeInstall && (
              <button
                onClick={onInstallClick}
                className="w-full py-3 rounded-2xl bg-[#0B1220] text-white font-bold text-sm flex items-center justify-center gap-2 hover:bg-slate-800 transition-colors min-h-[48px]"
              >
                <Download className="w-4 h-4 text-emerald-400" />
                Install Now (Google Chrome / Edge)
              </button>
            )}

            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 space-y-2 text-xs text-slate-700">
              <div className="font-display font-bold text-slate-900 flex items-center gap-1.5">
                <Smartphone className="w-4 h-4 text-emerald-600" />
                {isIOS ? 'iPhone / iPad (Safari)' : 'Android Phone (Google Chrome)'}
              </div>
              {isIOS ? (
                <ol className="space-y-1.5 list-decimal list-inside leading-relaxed">
                  <li>Tap the <strong>Share</strong> icon <Share className="w-3.5 h-3.5 inline -mt-0.5" /> at the bottom of Safari.</li>
                  <li>Scroll down and choose <strong>Add to Home Screen</strong>.</li>
                  <li>Tap <strong>Add</strong> — SchemeSense opens fullscreen like an app!</li>
                </ol>
              ) : (
                <ol className="space-y-1.5 list-decimal list-inside leading-relaxed">
                  <li>Open this secure <strong>HTTPS</strong> site in <strong>Google Chrome</strong>.</li>
                  <li>Tap the menu <MoreVertical className="w-3.5 h-3.5 inline -mt-0.5" /> at the top-right.</li>
                  <li>Tap <strong>Install app</strong> (or <strong>Add to Home screen</strong>) → confirm <strong>Install</strong>.</li>
                </ol>
              )}
            </div>

            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 space-y-1.5 text-xs text-slate-700">
              <div className="font-display font-bold text-slate-900 flex items-center gap-1.5">
                <Laptop className="w-4 h-4 text-blue-600" />
                Laptop / Desktop (Chrome or Edge)
              </div>
              <p className="leading-relaxed">
                Click the <strong>Install icon</strong> in the browser address bar (right side) or the <strong>Install App</strong> button in the header to add SchemeSense to your Start Menu / Desktop.
              </p>
            </div>

            {isSecure && (
              <div className="flex items-center justify-center gap-1.5 text-[11px] font-medium text-emerald-700 pt-1">
                <Lock className="w-3 h-3" />
                Verified HTTPS connection — safe to install
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
