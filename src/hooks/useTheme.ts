"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  DEFAULT_THEME_ID,
  getThemeDefinition,
  isThemeId,
  THEME_CHANGE_EVENT,
  THEME_STORAGE_KEY,
  THEMES,
  type ThemeDefinition,
  type ThemeId,
} from "@/utils/themes";

function readClientTheme(): ThemeId {
  if (typeof document === "undefined") {
    return DEFAULT_THEME_ID;
  }
  const attr = document.documentElement.dataset.theme;
  if (isThemeId(attr)) {
    return attr;
  }
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (isThemeId(stored)) {
      return stored;
    }
  } catch {
    // Ignore storage read errors in private mode
  }
  return DEFAULT_THEME_ID;
}

function applyThemeToDocument(themeId: ThemeId): void {
  if (typeof document === "undefined") return;
  const def = getThemeDefinition(themeId);
  const root = document.documentElement;
  root.classList.add("sd-theme-transition");
  root.dataset.theme = def.id;

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute("content", def.themeColor);
  }

  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, def.id);
  } catch {
    // Ignore storage quota / private mode errors
  }

  window.dispatchEvent(new CustomEvent(THEME_CHANGE_EVENT, { detail: def.id }));
  window.setTimeout(() => {
    root.classList.remove("sd-theme-transition");
  }, 220);
}

function subscribeTheme(callback: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }
  const onStorage = (e: StorageEvent) => {
    if (e.key === THEME_STORAGE_KEY && isThemeId(e.newValue)) {
      document.documentElement.dataset.theme = e.newValue;
      const metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) {
        metaTheme.setAttribute("content", getThemeDefinition(e.newValue).themeColor);
      }
      callback();
    }
  };
  window.addEventListener(THEME_CHANGE_EVENT, callback);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(THEME_CHANGE_EVENT, callback);
    window.removeEventListener("storage", onStorage);
  };
}

export interface UseThemeReturn {
  themeId: ThemeId;
  theme: ThemeDefinition;
  themes: readonly ThemeDefinition[];
  setTheme: (nextThemeId: ThemeId) => void;
}

export function useTheme(): UseThemeReturn {
  const themeId = useSyncExternalStore(
    subscribeTheme,
    readClientTheme,
    () => DEFAULT_THEME_ID
  );

  const setTheme = useCallback((nextThemeId: ThemeId) => {
    if (!isThemeId(nextThemeId)) return;
    applyThemeToDocument(nextThemeId);
  }, []);

  return {
    themeId,
    theme: getThemeDefinition(themeId),
    themes: THEMES,
    setTheme,
  };
}
