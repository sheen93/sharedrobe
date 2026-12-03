"use client";

import React, { useState } from "react";
import {
  Download,
  Smartphone,
  CheckCircle2,
  Share,
  PlusSquare,
  X,
  Sparkles,
  Loader2,
} from "lucide-react";
import { usePwaInstall } from "@/hooks/usePwaInstall";
import { cn } from "@/utils/cn";

export interface InstallPwaPromptProps {
  variant?: "banner" | "profile-card";
  className?: string;
}

export default function InstallPwaPrompt({
  variant = "banner",
  className,
}: InstallPwaPromptProps) {
  const {
    platform,
    isInstalled,
    canPromptInstall,
    isIosSafari,
    isDismissed,
    isPrompting,
    promptInstall,
    dismissPrompt,
  } = usePwaInstall();

  const [isIosSheetOpen, setIsIosSheetOpen] = useState(false);
  const [installFeedback, setInstallFeedback] = useState<string | null>(null);

  const handleInstallClick = async () => {
    if (canPromptInstall) {
      const outcome = await promptInstall();
      if (outcome === "accepted") {
        setInstallFeedback("ShareDrobe installed to your home screen!");
      } else if (outcome === "dismissed") {
        setInstallFeedback("Install cancelled — available anytime in Profile.");
      }
      return;
    }

    if (isIosSafari) {
      setIsIosSheetOpen(true);
    }
  };

  // Profile Card Variant (Always visible on /profile)
  if (variant === "profile-card") {
    return (
      <>
        <section
          aria-label="Mobile App Download"
          className={cn(
            "rounded-[22px] border border-hairline bg-surface p-4 shadow-card",
            className
          )}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span
                className={cn(
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                  isInstalled
                    ? "bg-sage-soft text-sage"
                    : "bg-accent-soft text-accent"
                )}
              >
                {isInstalled ? (
                  <CheckCircle2 className="h-5 w-5" />
                ) : (
                  <Smartphone className="h-5 w-5" />
                )}
              </span>
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-ink">
                  Download ShareDrobe App
                </h3>
                <p className="mt-0.5 text-[11px] text-ink-muted">
                  {isInstalled
                    ? "Running in standalone mobile app mode"
                    : platform === "chromium"
                    ? "1-tap home-screen install ready"
                    : platform === "ios"
                    ? "Add to iPhone or iPad Home Screen"
                    : "Open in iOS Safari or Chrome on mobile to install"}
                </p>
              </div>
            </div>

            {isInstalled ? (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-sage/25 bg-sage-soft px-2.5 py-1 font-mono text-[10px] font-bold text-sage">
                <CheckCircle2 className="h-3 w-3" />
                <span>App Installed</span>
              </span>
            ) : (
              <span className="shrink-0 rounded-full bg-surface-subtle px-2.5 py-1 font-mono text-[10px] font-bold text-ink-secondary">
                PWA
              </span>
            )}
          </div>

          {installFeedback && (
            <p className="mt-3 rounded-xl bg-accent-soft px-3 py-2 text-[11px] font-semibold text-ink">
              {installFeedback}
            </p>
          )}

          {!isInstalled && (canPromptInstall || isIosSafari) && (
            <div className="mt-3.5">
              <button
                type="button"
                disabled={isPrompting}
                onClick={handleInstallClick}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl bg-ink px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-editorial transition hover:bg-ink-hover active:scale-[0.985] disabled:opacity-60"
              >
                {isPrompting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Opening Installer...</span>
                  </>
                ) : isIosSafari ? (
                  <>
                    <Share className="h-4 w-4 text-accent" />
                    <span>Install on iPhone / iPad</span>
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4 text-accent" />
                    <span>Download ShareDrobe App</span>
                  </>
                )}
              </button>
            </div>
          )}

          {!isInstalled && !canPromptInstall && !isIosSafari && (
            <p className="mt-3 rounded-xl border border-hairline bg-surface-subtle px-3 py-2 text-[11px] leading-relaxed text-ink-muted">
              Look for the install icon in your browser address bar or Chrome menu (&quot;Install app&quot;) once served over HTTPS.
            </p>
          )}
        </section>

        <IosInstallSheet
          isOpen={isIosSheetOpen}
          onClose={() => setIsIosSheetOpen(false)}
        />
      </>
    );
  }

  // Smart Dismissible Banner Variant (mounted on MyDrobeClient `/`)
  if (isInstalled || isDismissed || (!canPromptInstall && !isIosSafari)) {
    return null;
  }

  return (
    <>
      <div
        role="region"
        aria-label="Install ShareDrobe App"
        className={cn(
          "mt-3 flex items-center justify-between gap-2.5 rounded-2xl border border-accent/30 bg-surface p-3 shadow-card animate-in fade-in duration-200",
          className
        )}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink text-white shadow-2xs">
            <Sparkles className="h-4 w-4 text-accent" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-extrabold text-ink">
              Install ShareDrobe
            </p>
            <p className="truncate text-[11px] text-ink-muted">
              {isIosSafari
                ? "Add to Home Screen for native speed"
                : "1-tap app download for your closet"}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            disabled={isPrompting}
            onClick={handleInstallClick}
            className="flex min-h-[38px] items-center gap-1.5 rounded-xl bg-ink px-3 py-1.5 text-[11px] font-bold text-white shadow-2xs transition hover:bg-ink-hover active:scale-95 disabled:opacity-60"
          >
            {isPrompting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5 text-accent" />
            )}
            <span>{isIosSafari ? "How to Add" : "Install"}</span>
          </button>

          <button
            type="button"
            onClick={dismissPrompt}
            aria-label="Dismiss install banner"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-hairline bg-surface-subtle text-ink-muted transition hover:text-ink active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <IosInstallSheet
        isOpen={isIosSheetOpen}
        onClose={() => setIsIosSheetOpen(false)}
      />
    </>
  );
}

function IosInstallSheet({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ios-install-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/55 p-0 backdrop-blur-xs sm:items-center sm:p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-[30px] border border-hairline bg-canvas p-5 pb-safe shadow-2xl sm:rounded-[30px] animate-in slide-in-from-bottom duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-hairline-strong sm:hidden" />

        <div className="flex items-start justify-between gap-3 border-b border-hairline pb-3.5">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-accent">
              iOS Home Screen App
            </p>
            <h3
              id="ios-install-title"
              className="mt-0.5 font-display text-xl font-bold text-ink"
            >
              Add ShareDrobe to iPhone
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close iOS install instructions"
            className="flex h-11 w-11 items-center justify-center rounded-2xl border border-hairline bg-surface text-ink-muted transition hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <ol className="mt-4 space-y-2.5 text-xs">
          <li className="flex items-center gap-3 rounded-2xl border border-hairline bg-surface p-3 shadow-card">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft font-mono text-xs font-extrabold text-accent">
              1
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-bold text-ink">Tap the Safari Share button</p>
              <p className="text-[11px] text-ink-muted">
                Look for the <Share className="inline h-3.5 w-3.5 text-accent" /> icon in your Safari toolbar.
              </p>
            </div>
          </li>
          <li className="flex items-center gap-3 rounded-2xl border border-hairline bg-surface p-3 shadow-card">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft font-mono text-xs font-extrabold text-accent">
              2
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-bold text-ink">Choose &quot;Add to Home Screen&quot;</p>
              <p className="text-[11px] text-ink-muted">
                Scroll down the share sheet and tap{" "}
                <PlusSquare className="inline h-3.5 w-3.5 text-ink" /> Add to Home Screen.
              </p>
            </div>
          </li>
          <li className="flex items-center gap-3 rounded-2xl border border-hairline bg-surface p-3 shadow-card">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sage-soft font-mono text-xs font-extrabold text-sage">
              3
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-bold text-ink">Tap &quot;Add&quot; to finish</p>
              <p className="text-[11px] text-ink-muted">
                Launch ShareDrobe from your Home Screen like a native app.
              </p>
            </div>
          </li>
        </ol>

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
