"use client";

import React from "react";
import { WifiOff, RotateCw, Shirt } from "lucide-react";

export default function OfflinePage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-sd-subtle px-4 py-8">
      <main
        data-offline-screen="true"
        className="w-full max-w-md rounded-[32px] border border-sd-border bg-sd-canvas p-6 text-center shadow-[0_24px_80px_-20px_rgb(var(--sd-shadow-rgb)/0.18)] sm:p-8"
      >
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-sd-primary text-sd-primary-fg shadow-editorial">
          <WifiOff className="h-7 w-7 text-sd-accent" />
        </div>

        <p className="mt-5 font-mono text-[10px] font-extrabold uppercase tracking-widest text-sd-accent-fg">
          Connection Paused
        </p>

        <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-sd-ink">
          You&apos;re Offline
        </h1>

        <p className="mt-2.5 text-xs leading-relaxed text-sd-ink-muted">
          Reconnect to Wi-Fi or cellular data to browse closets, post SOS
          requests, and sync your wardrobe.
        </p>

        <div className="mt-5 rounded-2xl border border-sd-border bg-sd-surface p-3.5 text-left shadow-card">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sd-accent-soft text-sd-accent">
              <Shirt className="h-4 w-4" />
            </span>
            <p className="text-[11px] leading-snug text-sd-ink-muted">
              Your saved garments, active loans, and 24h handoff passes stay
              safely synced in your ShareDrobe account.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-6 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-sd-primary px-5 py-3 text-xs font-bold uppercase tracking-wider text-sd-primary-fg shadow-editorial transition hover:bg-sd-primary-hover active:scale-95"
        >
          <RotateCw className="h-4 w-4 text-sd-accent" />
          <span>Try Again</span>
        </button>
      </main>
    </div>
  );
}
