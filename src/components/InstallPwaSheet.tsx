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
      className="fixed inset-0 z-50 flex items-end justify-center bg-sd-ink/55 p-0 backdrop-blur-xs animate-in fade-in duration-150 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-[30px] border border-sd-border bg-sd-canvas p-5 pb-safe shadow-2xl animate-in slide-in-from-bottom duration-200 sm:rounded-[30px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-sd-border-strong sm:hidden" />

        <div className="flex items-start justify-between gap-3 border-b border-sd-border pb-3.5">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-sd-accent-fg">
              {mode === "in-app"
                ? "Open In Browser"
                : "iOS Home Screen App"}
            </p>
            <h3
              id="install-pwa-sheet-title"
              className="mt-0.5 font-display text-xl font-bold text-sd-ink"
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
            className="flex h-11 w-11 items-center justify-center rounded-2xl border border-sd-border bg-sd-surface text-sd-ink-muted transition hover:text-sd-ink active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {mode === "ios" ? (
          <ol className="mt-4 space-y-2.5 text-xs">
            <li className="flex items-center gap-3 rounded-2xl border border-sd-border bg-sd-surface p-3 shadow-card">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sd-accent-soft font-mono text-xs font-extrabold text-sd-accent-fg">
                1
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-bold text-sd-ink">
                  Tap the Share button in Safari
                </p>
                <p className="text-[11px] text-sd-ink-muted">
                  Look for the{" "}
                  <Share className="inline h-3.5 w-3.5 text-sd-accent" /> icon in
                  your Safari toolbar.
                </p>
              </div>
            </li>
            <li className="flex items-center gap-3 rounded-2xl border border-sd-border bg-sd-surface p-3 shadow-card">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sd-accent-soft font-mono text-xs font-extrabold text-sd-accent-fg">
                2
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-bold text-sd-ink">
                  Tap &quot;Add to Home Screen&quot;
                </p>
                <p className="text-[11px] text-sd-ink-muted">
                  Scroll down the share sheet and pick{" "}
                  <PlusSquare className="inline h-3.5 w-3.5 text-sd-ink" /> Add to
                  Home Screen.
                </p>
              </div>
            </li>
            <li className="flex items-center gap-3 rounded-2xl border border-sd-border bg-sd-surface p-3 shadow-card">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sd-success-soft font-mono text-xs font-extrabold text-sd-success">
                3
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-bold text-sd-ink">
                  Tap &quot;Add&quot; to finish
                </p>
                <p className="text-[11px] text-sd-ink-muted">
                  Launch ShareDrobe from your Home Screen cleanly full-screen.
                </p>
              </div>
            </li>
          </ol>
        ) : (
          <div className="mt-4 space-y-3 text-xs">
            <ol className="space-y-2.5">
              <li className="flex items-center gap-3 rounded-2xl border border-sd-border bg-sd-surface p-3 shadow-card">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sd-accent-soft font-mono text-xs font-extrabold text-sd-accent-fg">
                  1
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-sd-ink">
                    Open menu or Browser icon
                  </p>
                  <p className="text-[11px] text-sd-ink-muted">
                    In-app viewers block installation. Tap{" "}
                    <Compass className="inline h-3.5 w-3.5 text-sd-accent" />{" "}
                    &quot;Open in Safari&quot; or Chrome (&vellip;).
                  </p>
                </div>
              </li>
              <li className="flex items-center gap-3 rounded-2xl border border-sd-border bg-sd-surface p-3 shadow-card">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sd-success-soft font-mono text-xs font-extrabold text-sd-success">
                  2
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-sd-ink">
                    Install straight to your Home Screen
                  </p>
                  <p className="text-[11px] text-sd-ink-muted">
                    Once opened in Safari or Chrome, tap Install / Add to Home
                    Screen.
                  </p>
                </div>
              </li>
            </ol>

            <button
              type="button"
              onClick={handleCopyAppLink}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border border-sd-accent/35 bg-sd-accent-soft px-4 py-2.5 text-xs font-bold text-sd-ink transition hover:bg-sd-accent/15 active:scale-[0.985]"
            >
              {copiedLink ? (
                <>
                  <Check className="h-4 w-4 text-sd-success" />
                  <span>Copied App Link ✓</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 text-sd-accent" />
                  <span>Copy App Link</span>
                </>
              )}
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-4 min-h-[46px] w-full rounded-2xl bg-sd-primary py-2.5 text-xs font-bold uppercase tracking-wider text-sd-primary-fg shadow-editorial transition hover:bg-sd-primary-hover active:scale-[0.985]"
        >
          Got It
        </button>
      </div>
    </div>
  );
}
