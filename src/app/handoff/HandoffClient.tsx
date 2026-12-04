"use client";

import React, { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import {
  QrCode,
  ShieldCheck,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Copy,
  Check,
  Share2,
  ScanLine,
  ArrowRight,
  Shirt,
  Users,
  Loader2,
} from "lucide-react";
import BottomNav from "@/components/BottomNav";
import GarmentImage from "@/components/GarmentImage";
import ScreenHeader from "@/components/ui/ScreenHeader";
import FormMessage from "@/components/ui/FormMessage";
import { verifyQrHandoff } from "@/app/sharedrobe/actions";
import { buildHandoffDeepLink } from "@/app/sharedrobe/constants";
import { shareViaNativeApi } from "@/utils/share";

export interface HandoffPreviewData {
  requestId: string;
  itemId: string;
  itemTitle: string;
  itemCategory: string;
  itemImageUrl: string;
  itemSize?: string | null;
  circleId: string;
  circleName: string;
  ownerName: string;
  borrowerName: string;
  durationIntent: string;
  expiresAt: string;
  token: string;
}

export type HandoffPageState =
  | { status: "ready"; preview: HandoffPreviewData }
  | { status: "already_verified"; preview: HandoffPreviewData }
  | { status: "lender_preview"; preview: HandoffPreviewData }
  | { status: "unauthorized"; reason: string; preview?: HandoffPreviewData }
  | { status: "already_returned"; reason: string; preview?: HandoffPreviewData }
  | { status: "rejected"; reason: string; preview?: HandoffPreviewData }
  | { status: "expired_token"; reason: string }
  | { status: "invalid_token"; reason: string }
  | { status: "not_found"; reason: string };

interface HandoffClientProps {
  state: HandoffPageState;
}

function formatRemainingTime(expiresAtIso: string, nowMs: number): string {
  const targetMs = new Date(expiresAtIso).getTime();
  if (Number.isNaN(targetMs)) return "24h window";
  const diff = Math.max(0, targetMs - nowMs);
  if (diff === 0) return "Expired";
  const hours = Math.floor(diff / (60 * 60 * 1000));
  const mins = Math.floor((diff % (60 * 60 * 1000)) / (60 * 1000));
  return hours > 0 ? `${hours}h ${mins}m left` : `${mins}m left`;
}

export default function HandoffClient({ state }: HandoffClientProps) {
  const [isPending, startTransition] = useTransition();
  const [verifiedMessage, setVerifiedMessage] = useState<string | null>(
    state.status === "already_verified"
      ? `In-person handoff verified! "${state.preview.itemTitle}" is stamped to your loan.`
      : null
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const preview = "preview" in state ? state.preview : undefined;

  useEffect(() => {
    if (!preview?.expiresAt) return;
    const id = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(id);
  }, [preview?.expiresAt]);

  const handleConfirmHandoff = () => {
    if (state.status !== "ready") return;
    setErrorMessage(null);

    startTransition(async () => {
      const res = await verifyQrHandoff(state.preview.token);
      if (!res.success) {
        setErrorMessage(res.error || "Unable to verify QR handoff.");
        return;
      }

      try {
        const confetti = (await import("canvas-confetti")).default;
        const rootStyles = getComputedStyle(document.documentElement);
        const confettiColors = [
          rootStyles.getPropertyValue("--sd-primary").trim() || "#1F4037",
          rootStyles.getPropertyValue("--sd-accent").trim() || "#C85A32",
          rootStyles.getPropertyValue("--sd-success").trim() || "#2E7D5B",
          rootStyles.getPropertyValue("--sd-spark").trim() || "#D99B38",
        ];
        confetti({
          particleCount: 95,
          spread: 72,
          origin: { y: 0.58 },
          colors: confettiColors,
        });
      } catch {
        // Ignore confetti errors
      }

      setVerifiedMessage(
        res.message ||
          `In-person handoff verified! "${state.preview.itemTitle}" is now on loan.`
      );
    });
  };

  const getShareUrl = () => {
    if (!preview) return "/handoff";
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    return buildHandoffDeepLink(origin, preview.token);
  };

  const handleCopyDeepLink = async () => {
    const link = getShareUrl();
    try {
      await navigator.clipboard.writeText(link);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      setErrorMessage("Could not copy link to clipboard.");
    }
  };

  const handleShareDeepLink = async () => {
    if (!preview) return;
    const res = await shareViaNativeApi({
      title: `ShareDrobe Handoff — ${preview.itemTitle}`,
      text: `Scan or tap to confirm picking up "${preview.itemTitle}" from ${preview.ownerName}.`,
      url: getShareUrl(),
    });
    if (!res.shared && res.message !== "Share cancelled.") {
      setErrorMessage(res.message);
    }
  };

  const remainingCountdown = preview
    ? formatRemainingTime(preview.expiresAt, nowMs)
    : null;
  const fallbackReason =
    "reason" in state
      ? state.reason
      : "This handoff link has already been completed.";

  return (
    <div className="flex min-h-dvh flex-col items-center bg-sd-subtle sm:py-6">
      <main className="relative flex w-full max-w-md flex-1 flex-col justify-between bg-sd-canvas sm:rounded-[36px] sm:border sm:border-sd-border sm:shadow-[0_24px_80px_-20px_rgb(var(--sd-shadow-rgb)/0.18)]">
        <div className="flex-1 px-4 pt-4 pb-8 sm:px-5 sm:pt-5">
          <ScreenHeader
            meta="In-Person Exchange"
            title="QR Handoff"
            action={
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-sd-border bg-sd-surface text-sd-accent shadow-card">
                <QrCode className="h-5 w-5" />
              </div>
            }
          />

          <div className="mt-4 space-y-4">
            {/* Verified Celebratory State */}
            {verifiedMessage && preview ? (
              <section className="rounded-[26px] border border-sd-success/35 bg-sd-surface p-6 text-center shadow-editorial animate-in zoom-in-95 duration-200">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-sd-success-soft text-sd-success shadow-card">
                  <CheckCircle2 className="h-9 w-9" />
                </div>
                <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-sd-success-soft px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-sd-success">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Garment Passport Stamped
                </span>
                <h2 className="mt-3 font-display text-2xl font-bold text-sd-ink">
                  Handoff Confirmed!
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-sd-ink-muted">
                  {verifiedMessage}
                </p>

                <div className="mt-4 flex items-center gap-3 rounded-2xl border border-sd-border bg-sd-subtle p-3 text-left">
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-sd-border bg-sd-surface">
                    <GarmentImage
                      src={preview.itemImageUrl}
                      alt={preview.itemTitle}
                      variant="avatar"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-sd-ink">
                      {preview.itemTitle}
                    </p>
                    <p className="mt-0.5 text-[11px] font-semibold text-sd-ink-muted">
                      From {preview.ownerName} • {preview.circleName}
                    </p>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <Link
                    href={`/items/${preview.itemId}?from=/sharedrobe/${preview.circleId}`}
                    className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-2xl bg-sd-primary px-4 py-2.5 text-xs font-bold text-sd-primary-fg shadow-editorial transition hover:bg-sd-primary-hover active:scale-98"
                  >
                    <span>Garment Passport</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    href={`/sharedrobe/${preview.circleId}`}
                    className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-2xl border border-sd-border bg-sd-subtle px-4 py-2.5 text-xs font-bold text-sd-ink transition hover:bg-sd-surface active:scale-98"
                  >
                    <Users className="h-3.5 w-3.5 text-sd-accent" />
                    <span>Open Circle</span>
                  </Link>
                </div>
              </section>
            ) : state.status === "ready" ? (
              /* Borrower Ready to Confirm Handoff */
              <section className="space-y-4">
                {errorMessage && (
                  <FormMessage tone="error">{errorMessage}</FormMessage>
                )}

                <div className="overflow-hidden rounded-[26px] border border-sd-border bg-sd-surface shadow-editorial">
                  <div className="relative aspect-[4/3] w-full bg-sd-subtle">
                    <GarmentImage
                      src={state.preview.itemImageUrl}
                      alt={state.preview.itemTitle}
                      variant="hero"
                      priority
                    />
                    <div className="absolute top-3 left-3 flex items-center gap-1.5 rounded-full bg-sd-primary/85 px-3 py-1 font-mono text-[10px] font-bold text-sd-primary-fg backdrop-blur-xs">
                      <Shirt className="h-3 w-3 text-sd-accent" />
                      <span>{state.preview.itemCategory}</span>
                      {state.preview.itemSize && (
                        <span>• {state.preview.itemSize}</span>
                      )}
                    </div>
                    {remainingCountdown && (
                      <div className="absolute top-3 right-3 flex items-center gap-1 rounded-full bg-sd-surface/95 px-2.5 py-1 font-mono text-[10px] font-bold text-sd-accent shadow-card backdrop-blur-xs">
                        <Clock className="h-3 w-3" />
                        <span>{remainingCountdown}</span>
                      </div>
                    )}
                  </div>

                  <div className="p-5">
                    <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-widest text-sd-accent">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Verified 24h Loan Handoff</span>
                    </div>

                    <h2 className="mt-1 font-display text-2xl font-bold text-sd-ink">
                      {state.preview.itemTitle}
                    </h2>

                    <div className="mt-3.5 space-y-2 rounded-2xl border border-sd-border bg-sd-subtle p-3.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sd-ink-muted">Lender</span>
                        <span className="font-bold text-sd-ink">
                          {state.preview.ownerName}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sd-ink-muted">Circle</span>
                        <span className="font-bold text-sd-ink">
                          {state.preview.circleName}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sd-ink-muted">Borrow Vibe</span>
                        <span className="font-mono text-[11px] font-bold text-sd-accent">
                          &ldquo;{state.preview.durationIntent}&rdquo;
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isPending}
                      onClick={handleConfirmHandoff}
                      className="mt-4 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-sd-primary px-4 py-3 text-xs font-bold uppercase tracking-wider text-sd-primary-fg shadow-editorial transition hover:bg-sd-primary-hover active:scale-[0.985] disabled:opacity-60"
                    >
                      {isPending ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Confirming Handoff...</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="h-4 w-4 text-sd-success" />
                          <span>Confirm In-Person Handoff</span>
                        </>
                      )}
                    </button>

                    <p className="mt-2.5 text-center text-[11px] text-sd-ink-muted">
                      Marks this piece as Lent Out to you and records a QR-Verified stamp in its Garment Passport.
                    </p>
                  </div>
                </div>
              </section>
            ) : state.status === "lender_preview" ? (
              /* Lender Opened Their Own Deep-Link */
              <section className="space-y-4">
                {errorMessage && (
                  <FormMessage tone="error">{errorMessage}</FormMessage>
                )}

                <div className="rounded-[26px] border border-sd-accent/35 bg-sd-surface p-5 shadow-editorial">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-sd-accent-soft px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-sd-accent-fg">
                    <QrCode className="h-3 w-3" />
                    Lender Handoff Link
                  </span>
                  <h2 className="mt-3 font-display text-xl font-bold text-sd-ink">
                    Share this with {state.preview.borrowerName}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-sd-ink-muted">
                    You&apos;re signed in as the lender of{" "}
                    <strong className="text-sd-ink">{state.preview.itemTitle}</strong>. Have{" "}
                    <strong className="text-sd-ink">{state.preview.borrowerName}</strong> scan your QR or open this handoff link on their phone to verify pickup.
                  </p>

                  {remainingCountdown && (
                    <div className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-sd-subtle px-3 py-1.5 font-mono text-[11px] font-bold text-sd-ink">
                      <Clock className="h-3.5 w-3.5 text-sd-accent" />
                      <span>{remainingCountdown}</span>
                    </div>
                  )}

                  <div className="mt-4 flex gap-2">
                    <button
                      type="button"
                      onClick={handleCopyDeepLink}
                      className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-2xl border border-sd-border bg-sd-subtle px-3 py-2 text-xs font-bold text-sd-ink transition hover:bg-sd-canvas active:scale-95"
                    >
                      {copiedLink ? (
                        <>
                          <Check className="h-4 w-4 text-sd-success" />
                          <span className="text-sd-success">Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4" />
                          <span>Copy Link</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={handleShareDeepLink}
                      className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-2xl bg-sd-primary px-3 py-2 text-xs font-bold text-sd-primary-fg shadow-card transition hover:bg-sd-primary-hover active:scale-95"
                    >
                      <Share2 className="h-4 w-4 text-sd-accent" />
                      <span>Share Link</span>
                    </button>
                  </div>

                  <Link
                    href={`/items/${state.preview.itemId}`}
                    className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-2xl border border-sd-border bg-sd-surface text-xs font-bold text-sd-ink-muted transition hover:text-sd-ink"
                  >
                    <span>Back to Garment Details</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </section>
            ) : (
              /* Error / Expired / Unauthorized / Already Returned Recovery Card */
              <section className="rounded-[26px] border border-sd-accent/35 bg-sd-surface p-6 text-center shadow-editorial">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-sd-accent-soft text-sd-accent">
                  <AlertTriangle className="h-7 w-7" />
                </div>
                <h2 className="mt-3.5 font-display text-xl font-bold text-sd-ink">
                  {state.status === "expired_token"
                    ? "Handoff Link Expired"
                    : state.status === "unauthorized"
                    ? "Different Account Expected"
                    : state.status === "already_returned"
                    ? "Garment Already Returned"
                    : "Unable to Verify Handoff"}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-sd-ink-muted">
                  {fallbackReason}
                </p>

                <div className="mt-5 flex flex-col gap-2">
                  <Link
                    href="/sharedrobe"
                    className="flex min-h-[46px] items-center justify-center gap-2 rounded-2xl bg-sd-primary px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-sd-primary-fg shadow-editorial transition hover:bg-sd-primary-hover"
                  >
                    <ScanLine className="h-4 w-4 text-sd-accent" />
                    <span>Open ShareDrobe Circles</span>
                  </Link>
                  <Link
                    href="/"
                    className="flex min-h-[44px] items-center justify-center rounded-2xl border border-sd-border bg-sd-subtle px-4 py-2 text-xs font-bold text-sd-ink transition hover:bg-sd-canvas"
                  >
                    Return to MyDrobe
                  </Link>
                </div>
              </section>
            )}
          </div>
        </div>

        <BottomNav />
      </main>
    </div>
  );
}
