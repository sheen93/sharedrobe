"use client";

import React from "react";
import { WifiOff, RotateCw, Shirt } from "lucide-react";

export default function OfflinePage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-backdrop px-4 py-8">
      <main
        data-offline-screen="true"
        className="w-full max-w-md rounded-[32px] border border-hairline bg-canvas p-6 text-center shadow-[0_24px_80px_-20px_rgba(23,20,26,0.18)] sm:p-8"
      >
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-ink text-white shadow-editorial">
          <WifiOff className="h-7 w-7 text-accent" />
        </div>

        <p className="mt-5 font-mono text-[10px] font-extrabold uppercase tracking-widest text-accent">
          Connection Paused
        </p>

        <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-ink">
          You&apos;re Offline
        </h1>

        <p className="mt-2.5 text-xs leading-relaxed text-ink-secondary">
          Reconnect to Wi-Fi or cellular data to browse closets, post SOS
          requests, and sync your wardrobe.
        </p>

        <div className="mt-5 rounded-2xl border border-hairline bg-surface p-3.5 text-left shadow-card">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
              <Shirt className="h-4 w-4" />
            </span>
            <p className="text-[11px] leading-snug text-ink-muted">
              Your saved garments, active loans, and 24h handoff passes stay
              safely synced in your ShareDrobe account.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-6 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-ink px-5 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-editorial transition hover:bg-ink-hover active:scale-95"
        >
          <RotateCw className="h-4 w-4 text-accent" />
          <span>Try Again</span>
        </button>
      </main>
    </div>
  );
}
