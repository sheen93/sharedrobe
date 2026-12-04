"use client";

import React, { useEffect, useState } from "react";
import { Share, PlusSquare, X, Check, Copy, Compass } from "lucide-react";

interface InstallPwaSheetProps {
  isOpen: boolean;
  mode: "ios" | "in-app";
  onClose: () => void;
}

export default function InstallPwaSheet({
  isOpen,
  mode,
  onClose,
}: InstallPwaSheetProps) {
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleCopyAppLink = async () => {
    if (typeof window === "undefined") return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 3000);
    } catch {
      setCopiedLink(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-pwa-sheet-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/55 p-0 backdrop-blur-xs animate-in fade-in duration-150 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-[30px] border border-hairline bg-canvas p-5 pb-safe shadow-2xl animate-in slide-in-from-bottom duration-200 sm:rounded-[30px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-hairline-strong sm:hidden" />

        <div className="flex items-start justify-between gap-3 border-b border-hairline pb-3.5">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-accent">
              {mode === "in-app"
                ? "Open In Browser"
                : "iOS Home Screen App"}
            </p>
            <h3
              id="install-pwa-sheet-title"
              className="mt-0.5 font-display text-xl font-bold text-ink"
            >
              {mode === "in-app"
                ? "Open in Safari or Chrome"
                : "Add ShareDrobe to iPhone"}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close install guide"
            className="flex h-11 w-11 items-center justify-center rounded-2xl border border-hairline bg-surface text-ink-muted transition hover:text-ink active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {mode === "ios" ? (
          <ol className="mt-4 space-y-2.5 text-xs">
            <li className="flex items-center gap-3 rounded-2xl border border-hairline bg-surface p-3 shadow-card">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft font-mono text-xs font-extrabold text-accent">
                1
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-bold text-ink">
                  Tap the Share button in Safari
                </p>
                <p className="text-[11px] text-ink-muted">
                  Look for the{" "}
                  <Share className="inline h-3.5 w-3.5 text-accent" /> icon in
                  your Safari toolbar.
                </p>
              </div>
            </li>
            <li className="flex items-center gap-3 rounded-2xl border border-hairline bg-surface p-3 shadow-card">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft font-mono text-xs font-extrabold text-accent">
                2
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-bold text-ink">
                  Tap &quot;Add to Home Screen&quot;
                </p>
                <p className="text-[11px] text-ink-muted">
                  Scroll down the share sheet and pick{" "}
                  <PlusSquare className="inline h-3.5 w-3.5 text-ink" /> Add to
                  Home Screen.
                </p>
              </div>
            </li>
            <li className="flex items-center gap-3 rounded-2xl border border-hairline bg-surface p-3 shadow-card">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sage-soft font-mono text-xs font-extrabold text-sage">
                3
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-bold text-ink">
                  Tap &quot;Add&quot; to finish
                </p>
                <p className="text-[11px] text-ink-muted">
                  Launch ShareDrobe from your Home Screen cleanly full-screen.
                </p>
              </div>
            </li>
          </ol>
        ) : (
          <div className="mt-4 space-y-3 text-xs">
            <ol className="space-y-2.5">
              <li className="flex items-center gap-3 rounded-2xl border border-hairline bg-surface p-3 shadow-card">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft font-mono text-xs font-extrabold text-accent">
                  1
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-ink">
                    Open menu or Browser icon
                  </p>
                  <p className="text-[11px] text-ink-muted">
                    In-app viewers block installation. Tap{" "}
                    <Compass className="inline h-3.5 w-3.5 text-accent" />{" "}
                    &quot;Open in Safari&quot; or Chrome (&vellip;).
                  </p>
                </div>
              </li>
              <li className="flex items-center gap-3 rounded-2xl border border-hairline bg-surface p-3 shadow-card">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sage-soft font-mono text-xs font-extrabold text-sage">
                  2
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-ink">
                    Install straight to your Home Screen
                  </p>
                  <p className="text-[11px] text-ink-muted">
                    Once opened in Safari or Chrome, tap Install / Add to Home
                    Screen.
                  </p>
                </div>
              </li>
            </ol>

            <button
              type="button"
              onClick={handleCopyAppLink}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border border-accent/35 bg-accent-soft px-4 py-2.5 text-xs font-bold text-ink transition hover:bg-accent/15 active:scale-[0.985]"
            >
              {copiedLink ? (
                <>
                  <Check className="h-4 w-4 text-sage" />
                  <span>Copied App Link ✓</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 text-accent" />
                  <span>Copy App Link</span>
                </>
              )}
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-4 min-h-[46px] w-full rounded-2xl bg-ink py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-editorial transition hover:bg-ink-hover active:scale-[0.985]"
        >
          Got It
        </button>
      </div>
    </div>
  );
}
