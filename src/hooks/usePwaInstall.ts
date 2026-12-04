"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
  prompt(): Promise<void>;
}

export type PwaInstallPlatform =
  | "chromium"
  | "ios"
  | "in-app"
  | "installed"
  | "unsupported";

export interface PwaInstallState {
  platform: PwaInstallPlatform;
  isStandalone: boolean;
  canPromptInstall: boolean;
  isIosSafari: boolean;
  isInAppBrowser: boolean;
  isDismissed: boolean;
  isPrompting: boolean;
}

export interface PwaUpdateState {
  hasUpdate: boolean;
  isOnline: boolean;
  applyUpdate: () => void;
}

export interface UsePwaInstallReturn extends PwaInstallState, PwaUpdateState {
  promptInstall: () => Promise<"accepted" | "dismissed" | "unavailable">;
  dismissBanner: () => void;
  /** Backwards-compatible alias for isStandalone */
  isInstalled: boolean;
  /** Backwards-compatible alias for dismissBanner */
  dismissPrompt: () => void;
}

const DISMISS_STORAGE_KEY = "sharedrobe:pwa-banner-dismissed-at";
const DISMISS_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;
const IN_APP_BROWSER_REGEX =
  /FBAN|FBAV|Instagram|Line\/|TikTok|Bytedance|Snapchat|Twitter|WhatsApp|LinkedInApp/i;

let deferredPromptEvent: BeforeInstallPromptEvent | null = null;
let installedByEvent = false;
let listenersInitialized = false;
let swRegistrationStarted = false;
let swHasUpdate = false;
let swWaitingWorker: ServiceWorker | null = null;
let isReloadingForUpdate = false;
const subscribers = new Set<() => void>();

function notifySubscribers() {
  subscribers.forEach((cb) => cb());
}

function markWaitingWorker(worker: ServiceWorker | null) {
  if (!worker) return;
  swWaitingWorker = worker;
  swHasUpdate = true;
  notifySubscribers();
}

export async function registerShareDrobeServiceWorker(): Promise<void> {
  if (
    process.env.NODE_ENV !== "production" ||
    typeof window === "undefined" ||
    !("serviceWorker" in navigator) ||
    swRegistrationStarted
  ) {
    return;
  }

  swRegistrationStarted = true;

  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (swHasUpdate && !isReloadingForUpdate) {
      isReloadingForUpdate = true;
      swHasUpdate = false;
      window.location.reload();
    }
  });

  try {
    const registration = await navigator.serviceWorker.register("/sw.js", {
      scope: "/",
      updateViaCache: "none",
    });

    if (registration.waiting) {
      markWaitingWorker(registration.waiting);
    }

    registration.addEventListener("updatefound", () => {
      const nextWorker = registration.installing;
      if (!nextWorker) return;
      nextWorker.addEventListener("statechange", () => {
        if (
          nextWorker.state === "installed" &&
          navigator.serviceWorker.controller
        ) {
          markWaitingWorker(registration.waiting || nextWorker);
        }
      });
    });

    await registration.update().catch(() => {});
  } catch {
    swRegistrationStarted = false;
  }
}

function initGlobalListeners() {
  if (listenersInitialized || typeof window === "undefined") return;
  listenersInitialized = true;

  window.addEventListener("beforeinstallprompt", (event: Event) => {
    event.preventDefault();
    deferredPromptEvent = event as BeforeInstallPromptEvent;
    notifySubscribers();
  });

  window.addEventListener("appinstalled", () => {
    deferredPromptEvent = null;
    installedByEvent = true;
    notifySubscribers();
  });

  window.addEventListener("online", notifySubscribers);
  window.addEventListener("offline", notifySubscribers);

  const mediaQuery = window.matchMedia?.("(display-mode: standalone)");
  mediaQuery?.addEventListener?.("change", notifySubscribers);
}

function subscribe(callback: () => void) {
  initGlobalListeners();
  subscribers.add(callback);
  return () => {
    subscribers.delete(callback);
  };
}

function detectStandalone(): boolean {
  if (typeof window === "undefined") return false;
  if (installedByEvent) return true;
  const standaloneMedia =
    window.matchMedia?.("(display-mode: standalone)").matches ?? false;
  const iosStandalone =
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return standaloneMedia || iosStandalone;
}

function detectInAppBrowser(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  return IN_APP_BROWSER_REGEX.test(ua);
}

function detectIosSafari(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  if (IN_APP_BROWSER_REGEX.test(ua)) return false;
  const isIosDevice =
    /iphone|ipad|ipod/i.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (!isIosDevice) return false;
  const isAltIosBrowser = /CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);
  return !isAltIosBrowser && /Safari/i.test(ua);
}

function readOnlineStatus(): boolean {
  if (typeof navigator === "undefined") return true;
  return navigator.onLine !== false;
}

function readDismissedCooldown(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = localStorage.getItem(DISMISS_STORAGE_KEY);
    if (!raw) return false;
    const dismissedAt = Number(raw);
    if (!Number.isFinite(dismissedAt)) return false;
    return Date.now() - dismissedAt < DISMISS_COOLDOWN_MS;
  } catch {
    return false;
  }
}

function writeDismissedTimestamp() {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now()));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function usePwaInstall(): UsePwaInstallReturn {
  const promptEvent = useSyncExternalStore(
    subscribe,
    () => deferredPromptEvent,
    () => null
  );

  const isStandalone = useSyncExternalStore(
    subscribe,
    detectStandalone,
    () => false
  );

  const isInAppRaw = useSyncExternalStore(
    subscribe,
    detectInAppBrowser,
    () => false
  );

  const isIosRaw = useSyncExternalStore(
    subscribe,
    detectIosSafari,
    () => false
  );

  const isOnline = useSyncExternalStore(
    subscribe,
    readOnlineStatus,
    () => true
  );

  const hasUpdate = useSyncExternalStore(
    subscribe,
    () => swHasUpdate,
    () => false
  );

  const persistedDismissed = useSyncExternalStore(
    subscribe,
    readDismissedCooldown,
    () => false
  );

  const [isPrompting, setIsPrompting] = useState(false);
  const [localDismissed, setLocalDismissed] = useState(false);

  useEffect(() => {
    initGlobalListeners();
  }, []);

  const isInAppBrowser = isInAppRaw && !isStandalone;
  const isIosSafari = isIosRaw && !isStandalone && !isInAppBrowser;
  const canPromptInstall =
    Boolean(promptEvent) && !isStandalone && !isInAppBrowser && !isIosSafari;

  const platform: PwaInstallPlatform = isStandalone
    ? "installed"
    : isInAppBrowser
    ? "in-app"
    : isIosSafari
    ? "ios"
    : canPromptInstall
    ? "chromium"
    : "unsupported";

  const promptInstall = useCallback(async (): Promise<
    "accepted" | "dismissed" | "unavailable"
  > => {
    const activeEvent = deferredPromptEvent;
    if (!activeEvent) {
      return "unavailable";
    }

    setIsPrompting(true);
    try {
      await activeEvent.prompt();
      const choice = await activeEvent.userChoice;
      deferredPromptEvent = null;
      if (choice.outcome === "accepted") {
        installedByEvent = true;
      }
      notifySubscribers();
      return choice.outcome;
    } catch {
      return "unavailable";
    } finally {
      setIsPrompting(false);
    }
  }, []);

  const dismissBanner = useCallback(() => {
    setLocalDismissed(true);
    writeDismissedTimestamp();
    notifySubscribers();
  }, []);

  const applyUpdate = useCallback(() => {
    if (swWaitingWorker) {
      swWaitingWorker.postMessage({ type: "SKIP_WAITING" });
      return;
    }
    swHasUpdate = false;
    window.location.reload();
  }, []);

  return {
    platform,
    isStandalone,
    canPromptInstall,
    isIosSafari,
    isInAppBrowser,
    isDismissed: localDismissed || persistedDismissed,
    isPrompting,
    hasUpdate,
    isOnline,
    promptInstall,
    dismissBanner,
    applyUpdate,
    isInstalled: isStandalone,
    dismissPrompt: dismissBanner,
  };
}
