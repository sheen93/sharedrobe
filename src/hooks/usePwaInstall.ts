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
  | "installed"
  | "unsupported";

export interface UsePwaInstallReturn {
  platform: PwaInstallPlatform;
  isInstalled: boolean;
  canPromptInstall: boolean;
  isIosSafari: boolean;
  isDismissed: boolean;
  isPrompting: boolean;
  promptInstall: () => Promise<"accepted" | "dismissed" | "unavailable">;
  dismissPrompt: () => void;
}

const DISMISS_STORAGE_KEY = "sharedrobe_pwa_prompt_dismissed_until";
const DISMISS_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;

let deferredPromptEvent: BeforeInstallPromptEvent | null = null;
let installedByEvent = false;
let listenersInitialized = false;
const subscribers = new Set<() => void>();

function notifySubscribers() {
  subscribers.forEach((cb) => cb());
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

  const mediaQuery = window.matchMedia?.("(display-mode: standalone)");
  mediaQuery?.addEventListener?.("change", () => {
    notifySubscribers();
  });
}

function subscribe(callback: () => void) {
  initGlobalListeners();
  subscribers.add(callback);
  return () => {
    subscribers.delete(callback);
  };
}

function getPromptEventSnapshot(): BeforeInstallPromptEvent | null {
  return deferredPromptEvent;
}

function getServerPromptSnapshot(): BeforeInstallPromptEvent | null {
  return null;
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

function detectIosSafari(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  const isIosDevice =
    /iphone|ipad|ipod/i.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (!isIosDevice) return false;
  // iOS Chrome / Firefox / Edge also rely on Add to Home Screen via Share Sheet in Safari
  const isCriOSOrFxiOS = /CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);
  return !isCriOSOrFxiOS || /Safari/i.test(ua);
}

function readDismissedCooldown(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = localStorage.getItem(DISMISS_STORAGE_KEY);
    if (!raw) return false;
    const until = Number(raw);
    if (!Number.isFinite(until)) return false;
    return Date.now() < until;
  } catch {
    return false;
  }
}

export function usePwaInstall(): UsePwaInstallReturn {
  const promptEvent = useSyncExternalStore(
    subscribe,
    getPromptEventSnapshot,
    getServerPromptSnapshot
  );

  const [isPrompting, setIsPrompting] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);

  const isStandalone = useSyncExternalStore(
    subscribe,
    detectStandalone,
    () => false
  );

  const isIos = useSyncExternalStore(
    subscribe,
    detectIosSafari,
    () => false
  );

  const persistedDismissed = useSyncExternalStore(
    subscribe,
    readDismissedCooldown,
    () => false
  );

  useEffect(() => {
    initGlobalListeners();
  }, []);

  const canPromptInstall = Boolean(promptEvent) && !isStandalone;
  const isIosSafari = isIos && !isStandalone;

  const platform: PwaInstallPlatform = isStandalone
    ? "installed"
    : canPromptInstall
    ? "chromium"
    : isIosSafari
    ? "ios"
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

  const dismissPrompt = useCallback(() => {
    setIsDismissed(true);
    try {
      localStorage.setItem(
        DISMISS_STORAGE_KEY,
        String(Date.now() + DISMISS_COOLDOWN_MS)
      );
      notifySubscribers();
    } catch {
      // Ignore storage failure
    }
  }, []);

  return {
    platform,
    isInstalled: isStandalone,
    canPromptInstall,
    isIosSafari,
    isDismissed: isDismissed || persistedDismissed,
    isPrompting,
    promptInstall,
    dismissPrompt,
  };
}
