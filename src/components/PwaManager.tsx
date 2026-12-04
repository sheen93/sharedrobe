"use client";

import React, { useEffect, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { Download, RotateCw, Sparkles, X, Compass } from "lucide-react";
import {
  registerShareDrobeServiceWorker,
  usePwaInstall,
} from "@/hooks/usePwaInstall";
import { cn } from "@/utils/cn";

const InstallPwaSheet = dynamic(
  () => import("@/components/InstallPwaSheet"),
  { ssr: false }
);

function subscribeOnlineStatus(callback: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getOnlineStatusSnapshot(): boolean {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return false;
  }
  if (
    typeof document !== "undefined" &&
    document.querySelector('[data-offline-screen="true"]') !== null
  ) {
    return false;
  }
  return true;
}

function getOnlineStatusServerSnapshot(): boolean {
  return true;
}

export default function PwaManager() {
  const pathname = usePathname() || "/";
  const isOnlineAndNotOfflineScreen = useSyncExternalStore(
    subscribeOnlineStatus,
    getOnlineStatusSnapshot,
    getOnlineStatusServerSnapshot
  );
  const {
    isStandalone,
    canPromptInstall,
    isIosSafari,
    isInAppBrowser,
    isDismissed,
    isPrompting,
    hasUpdate,
    promptInstall,
    dismissBanner,
    applyUpdate,
  } = usePwaInstall();

  const [sheetMode, setSheetMode] = useState<"ios" | "in-app" | null>(null);

  useEffect(() => {
    void registerShareDrobeServiceWorker();
  }, []);

  const handleInstallPress = async () => {
    if (canPromptInstall) {
      await promptInstall();
      return;
    }
    if (isInAppBrowser) {
      setSheetMode("in-app");
      return;
    }
    if (isIosSafari) {
      setSheetMode("ios");
    }
  };

  const hasBottomNav =
    !pathname.startsWith("/login") &&
    !pathname.startsWith("/handoff") &&
    !pathname.startsWith("/offline");

  const showInstallBanner =
    !isStandalone &&
    !isDismissed &&
    pathname !== "/offline" &&
    isOnlineAndNotOfflineScreen &&
    (canPromptInstall || isIosSafari || isInAppBrowser);

  if (!hasUpdate && !showInstallBanner && !sheetMode) {
    return null;
  }

  return (
    <>
      <div
        className={cn(
          "pointer-events-none fixed inset-x-0 z-40 flex flex-col items-center gap-2 px-4",
          hasBottomNav
            ? "bottom-[calc(78px+env(safe-area-inset-bottom))]"
            : "bottom-[max(1rem,env(safe-area-inset-bottom))]"
        )}
      >
        {hasUpdate && (
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-auto flex w-full max-w-md items-center justify-between gap-2.5 rounded-2xl border border-sd-accent/40 bg-sd-primary px-3.5 py-2.5 text-sd-primary-fg shadow-editorial"
          >
            <div className="flex min-w-0 items-center gap-2">
              <Sparkles className="h-4 w-4 shrink-0 text-sd-accent" />
              <span className="truncate text-xs font-semibold">
                New ShareDrobe version ready
              </span>
            </div>
            <button
              type="button"
              onClick={applyUpdate}
              className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-xl bg-sd-accent-fg px-3 py-1.5 text-[11px] font-bold text-sd-primary-fg shadow-2xs transition hover:brightness-95 active:scale-95"
            >
              <RotateCw className="h-3 w-3" />
              <span>Refresh</span>
            </button>
          </div>
        )}

        {showInstallBanner && (
          <div
            role="region"
            aria-label="Install ShareDrobe App"
            className="pointer-events-auto flex w-full max-w-md items-center justify-between gap-2 rounded-2xl border border-sd-accent/30 bg-sd-surface p-2.5 shadow-editorial"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sd-primary text-sd-primary-fg shadow-2xs">
                {isInAppBrowser ? (
                  <Compass className="h-4 w-4 text-sd-accent" />
                ) : (
                  <Sparkles className="h-4 w-4 text-sd-accent" />
                )}
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-sd-ink">
                  {isInAppBrowser ? "Open in Browser" : "Install ShareDrobe"}
                </p>
                <p className="truncate text-[10px] text-sd-ink-muted">
                  {isInAppBrowser
                    ? "Open in Safari or Chrome"
                    : isIosSafari
                    ? "Add to Home Screen in 3 taps"
                    : "1-tap phone app install"}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                disabled={isPrompting}
                onClick={handleInstallPress}
                className="flex min-h-[38px] items-center gap-1.5 rounded-xl bg-sd-primary px-3 py-1.5 text-[11px] font-bold text-sd-primary-fg shadow-2xs transition hover:bg-sd-primary-hover active:scale-95 disabled:opacity-60"
              >
                <Download className="h-3.5 w-3.5 text-sd-accent" />
                <span>
                  {canPromptInstall
                    ? "Install"
                    : isInAppBrowser
                    ? "How to Open"
                    : "How to Add"}
                </span>
              </button>

              <button
                type="button"
                onClick={dismissBanner}
                aria-label="Dismiss install banner"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-sd-border bg-sd-subtle text-sd-ink-muted transition hover:text-sd-ink active:scale-95"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {sheetMode && (
        <InstallPwaSheet
          isOpen={true}
          mode={sheetMode}
          onClose={() => setSheetMode(null)}
        />
      )}
    </>
  );
}
