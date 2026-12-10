import React, { useEffect, useState } from 'react';
import { Check, Copy, Download, Share2, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'rail' | 'compact' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'rail' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Open install dialog automatically when opened via direct ?install=1 link (only for the active viewport button)
  useEffect(() => {
    if (variant !== 'rail' && variant !== 'compact') return;
    if (typeof window === 'undefined' || isInstalled) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('install') !== '1') return;
    const isDesktop = window.matchMedia('(min-width: 640px)').matches;
    if ((variant === 'rail' && isDesktop) || (variant === 'compact' && !isDesktop)) {
      setShowGuide(true);
    }
  }, [variant, isInstalled]);

  if (isInstalled) {
    if (variant === 'card') {
      return (
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-tp-success/15 text-tp-success text-[13px] font-bold">
          <Check className="w-4 h-4" aria-hidden="true" />
          <span>Installed as App</span>
        </div>
      );
    }
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  const installUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/?install=1` : '/?install=1';

  const handleCopyInstallLink = async () => {
    try {
      await navigator.clipboard.writeText(installUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  return (
    <>
      {variant === 'compact' ? (
        <button
          type="button"
          onClick={() => void handleClick()}
          aria-label="Install App"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-tp-elevated hover:bg-tp-hover-strong border border-tp-border text-[12px] font-bold text-tp-text transition-colors whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5 text-tp-accent" aria-hidden="true" />
          <span>Install</span>
        </button>
      ) : variant === 'card' ? (
        <button
          type="button"
          onClick={() => void handleClick()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-tp-accent hover:bg-tp-accent-hover text-white text-[14px] font-bold transition-colors"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>{isInstallable ? 'Install App Now' : 'Download / Install App'}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => void handleClick()}
          aria-label="Install App"
          className="w-[52px] xl:w-[90%] h-[46px] rounded-full border border-tp-border bg-tp-bg-secondary hover:bg-tp-hover-strong text-tp-text font-bold text-[14px] flex items-center justify-center gap-2 transition-colors"
        >
          <Download className="w-5 h-5 text-tp-accent shrink-0" aria-hidden="true" />
          <span className="hidden xl:inline whitespace-nowrap">Install App</span>
        </button>
      )}

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-sm rounded-2xl bg-tp-bg border border-tp-border p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between gap-3">
              <h3 id="pwa-guide-title" className="font-display text-[18px] font-extrabold text-tp-text">
                Download &amp; Install TXP App
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install instructions"
                className="w-8 h-8 rounded-full flex items-center justify-center text-tp-text-secondary hover:bg-tp-hover-strong"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {isInstallable && (
              <button
                type="button"
                onClick={() => void install()}
                className="w-full py-2.5 rounded-full bg-tp-accent hover:bg-tp-accent-hover text-white text-[14px] font-bold flex items-center justify-center gap-2 transition-colors"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Install Now</span>
              </button>
            )}

            {isIOS ? (
              <div className="space-y-2.5 text-[14px] text-tp-text-secondary leading-5">
                <p>Add TXP to your iPhone or iPad Home Screen for full-screen standalone access:</p>
                <ol className="list-decimal list-inside space-y-1.5 text-tp-text">
                  <li>
                    Tap the <strong className="inline-flex items-center gap-1"><Share2 className="w-3.5 h-3.5 text-tp-accent inline" /> Share</strong> button in Safari.
                  </li>
                  <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                  <li>Tap <strong>Add</strong> to launch directly from your home screen.</li>
                </ol>
              </div>
            ) : (
              <div className="space-y-2.5 text-[14px] text-tp-text-secondary leading-5">
                <p>Install TXP as a standalone desktop or Android app:</p>
                <ol className="list-decimal list-inside space-y-1.5 text-tp-text">
                  <li>Open this link in Chrome, Edge, or Brave.</li>
                  <li>Tap the address bar install icon or browser menu <strong>Install app / Add to Home screen</strong>.</li>
                </ol>
              </div>
            )}

            <div className="p-2.5 rounded-xl bg-tp-elevated border border-tp-border flex items-center justify-between gap-2">
              <span className="text-[12px] text-tp-text-secondary truncate">{installUrl}</span>
              <button
                type="button"
                onClick={() => void handleCopyInstallLink()}
                aria-label="Copy install link"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-tp-bg hover:bg-tp-hover-strong border border-tp-border text-[12px] font-bold text-tp-text shrink-0"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-tp-success" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-tp-accent" aria-hidden="true" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2.5 rounded-full bg-tp-btn-light-bg text-tp-btn-light-text text-[14px] font-bold hover:opacity-90"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
