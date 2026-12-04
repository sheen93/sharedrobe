"use client";

import React from "react";
import { Check, Palette } from "lucide-react";
import { useTheme } from "@/hooks/useTheme";
import { cn } from "@/utils/cn";

export interface ThemeSwitcherProps {
  variant?: "cards" | "compact";
  className?: string;
}

export default function ThemeSwitcher({
  variant = "cards",
  className,
}: ThemeSwitcherProps) {
  const { themeId, themes, setTheme } = useTheme();

  if (variant === "compact") {
    return (
      <div
        role="group"
        aria-label="Preview color palette"
        className={cn(
          "mt-4 flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-sd-border bg-sd-surface/90 px-3 py-2 shadow-card",
          className
        )}
      >
        <span className="flex items-center gap-1.5 pr-1 text-[10px] font-bold uppercase tracking-wider text-sd-ink-muted">
          <Palette className="h-3.5 w-3.5 text-sd-accent" />
          <span>Palette</span>
        </span>
        {themes.map((item) => {
          const isActive = item.id === themeId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTheme(item.id)}
              aria-label={`Switch theme to ${item.name}`}
              aria-pressed={isActive}
              title={item.name}
              className={cn(
                "flex h-7 w-7 items-center justify-center rounded-full border transition active:scale-95",
                isActive
                  ? "border-sd-primary ring-2 ring-sd-primary/25 scale-105"
                  : "border-sd-border hover:border-sd-border-strong"
              )}
              style={{
                background: `linear-gradient(135deg, ${item.tokens.primary} 55%, ${item.tokens.accent} 55%)`,
              }}
            >
              {isActive && (
                <Check className="h-3.5 w-3.5 text-white drop-shadow-xs" />
              )}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <section
      aria-label="App Theme & Outlook"
      className={cn(
        "rounded-[22px] border border-sd-border bg-sd-surface p-4 shadow-card",
        className
      )}
    >
      <div className="flex items-center justify-between border-b border-sd-border pb-3">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sd-accent-soft text-sd-accent-fg">
            <Palette className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-sd-ink">
              App Theme &amp; Outlook
            </h3>
            <p className="text-[11px] text-sd-ink-muted">
              Curated palettes synced live with status bar
            </p>
          </div>
        </div>
        <span className="rounded-lg bg-sd-accent-soft px-2 py-1 font-mono text-[10px] font-bold text-sd-accent-fg">
          5 Palettes
        </span>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2.5">
        {themes.map((item) => {
          const isActive = item.id === themeId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTheme(item.id)}
              aria-pressed={isActive}
              className={cn(
                "flex w-full items-center justify-between gap-3 rounded-2xl border p-3 text-left transition active:scale-[0.99]",
                isActive
                  ? "border-sd-primary bg-sd-subtle/75 ring-2 ring-sd-primary/15"
                  : "border-sd-border bg-sd-surface hover:border-sd-border-strong hover:bg-sd-subtle/40"
              )}
            >
              <div className="flex min-w-0 items-center gap-3">
                {/* 3-swatch mini palette preview bar */}
                <div
                  aria-hidden="true"
                  className="flex h-10 w-14 shrink-0 overflow-hidden rounded-xl border border-sd-border shadow-2xs"
                >
                  <span
                    className="flex-1"
                    style={{ backgroundColor: item.tokens.canvas }}
                  />
                  <span
                    className="flex-1"
                    style={{ backgroundColor: item.tokens.primary }}
                  />
                  <span
                    className="w-3.5 shrink-0"
                    style={{ backgroundColor: item.tokens.accent }}
                  />
                </div>

                <div className="min-w-0">
                  <p className="truncate text-xs font-extrabold text-sd-ink">
                    {item.name}
                  </p>
                  <p className="truncate text-[11px] text-sd-ink-muted">
                    {item.tagline}
                  </p>
                </div>
              </div>

              <span
                className={cn(
                  "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition",
                  isActive
                    ? "border-sd-primary bg-sd-primary text-sd-primary-fg"
                    : "border-sd-border bg-sd-canvas text-transparent"
                )}
              >
                <Check className="h-3.5 w-3.5" />
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
