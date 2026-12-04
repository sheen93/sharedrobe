"use client";

import React, { useEffect, useState } from "react";
import QRCode from "react-qr-code";
import GarmentImage from "@/components/GarmentImage";
import {
  X,
  QrCode,
  Clock,
  Check,
  Copy,
  Sparkles,
  ShieldCheck,
  Share2,
} from "lucide-react";
import { buildHandoffDeepLink } from "@/app/sharedrobe/constants";
import { shareViaNativeApi } from "@/utils/share";

interface HandoffQrModalProps {
  isOpen: boolean;
  onClose: () => void;
  token: string;
  expiresAt: string;
  itemTitle: string;
  itemImageUrl: string;
  borrowerName: string;
  circleName?: string;
  durationIntent?: string;
}

function formatCountdown(expiresAt: string, nowMs: number): string {
  const expMs = new Date(expiresAt).getTime();
  if (Number.isNaN(expMs)) return "24 hours";
  const remaining = Math.max(0, expMs - nowMs);
  if (remaining === 0) return "Expired";
  const hours = Math.floor(remaining / (60 * 60 * 1000));
  const mins = Math.floor((remaining % (60 * 60 * 1000)) / (60 * 1000));
  return hours > 0 ? `Expires in ${hours}h ${mins}m` : `Expires in ${mins}m`;
}

export default function HandoffQrModal({
  isOpen,
  onClose,
  token,
  expiresAt,
  itemTitle,
  itemImageUrl,
  borrowerName,
  circleName,
  durationIntent,
}: HandoffQrModalProps) {
  const [copied, setCopied] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!isOpen) return;
    const interval = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(interval);
  }, [isOpen]);

  if (!isOpen) return null;

  const origin =
    typeof window !== "undefined" ? window.location.origin : "";
  const handoffUrl = buildHandoffDeepLink(origin, token);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(handoffUrl);
      setCopied(true);
      setShareNote(null);
      setTimeout(() => setCopied(false), 2200);
    } catch (e) {
      console.warn("Failed to copy handoff link to clipboard:", e);
    }
  };

  const handleShareLink = async () => {
    const res = await shareViaNativeApi({
      title: `ShareDrobe Handoff — ${itemTitle}`,
      text: `Scan or tap to confirm borrowing "${itemTitle}" from my closet.`,
      url: handoffUrl,
    });
    setShareNote(res.message);
    setTimeout(() => setShareNote(null), 3000);
  };

  let formattedExpiry = "24 hours";
  try {
    const expDate = new Date(expiresAt);
    if (!isNaN(expDate.getTime())) {
      formattedExpiry = expDate.toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
        month: "short",
        day: "numeric",
      });
    }
  } catch {
    // fallback
  }

  const countdownLabel = formatCountdown(expiresAt, nowMs);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-sd-ink/60 p-0 backdrop-blur-xs sm:items-center sm:p-4 animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-t-[30px] border border-sd-border bg-sd-canvas p-5 pb-safe shadow-2xl sm:rounded-[30px] animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-sd-border-strong sm:hidden" />

        {/* Header */}
        <div className="flex items-center justify-between border-b border-sd-border pb-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sd-primary text-sd-primary-fg shadow-card">
              <QrCode size={18} className="text-sd-accent" />
            </span>
            <div>
              <h3
                id="qr-modal-title"
                className="font-display text-base font-bold text-sd-ink"
              >
                Handoff QR Code
              </h3>
              <p className="font-mono text-[10px] font-semibold text-sd-ink-muted">
                24-Hour Verified Deep Link
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-2xl border border-sd-border bg-sd-surface text-sd-ink-muted transition hover:text-sd-ink"
            aria-label="Close QR Modal"
          >
            <X size={16} />
          </button>
        </div>

        {/* Garment & Borrower Context */}
        <div className="mt-3.5 flex items-center gap-3 rounded-2xl border border-sd-border bg-sd-surface p-3 shadow-card">
          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-sd-border bg-sd-subtle">
            {itemImageUrl ? (
              <GarmentImage
                src={itemImageUrl}
                alt={itemTitle}
                variant="avatar"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-sd-subtle text-sd-accent">
                <Sparkles size={16} />
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h4 className="truncate text-xs font-bold text-sd-ink">
              {itemTitle}
            </h4>
            <p className="truncate text-[11px] font-semibold text-sd-accent">
              Borrower: <span className="font-bold text-sd-ink">{borrowerName}</span>
            </p>
            {durationIntent && (
              <p className="truncate font-mono text-[10px] text-sd-ink-muted">
                Duration: {durationIntent}
                {circleName ? ` • ${circleName}` : ""}
              </p>
            )}
          </div>
        </div>

        {/* QR Code Container (Universal HTTPS Deep-Link Payload) */}
        <div className="mt-4 flex flex-col items-center justify-center rounded-[24px] border-2 border-dashed border-sd-border-strong bg-sd-subtle p-4 shadow-inner">
          <div className="rounded-2xl border border-sd-border bg-white p-3.5 shadow-card">
            <QRCode
              value={handoffUrl}
              size={180}
              bgColor="#FFFFFF"
              fgColor="#182C26"
              level="M"
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full border border-sd-accent/30 bg-sd-accent-soft px-3 py-1 font-mono text-[10px] font-bold text-sd-ink">
              <Clock size={12} className="text-sd-accent" />
              <span>{countdownLabel}</span>
            </span>
            <span className="font-mono text-[10px] text-sd-ink-muted">
              Valid until {formattedExpiry}
            </span>
          </div>
        </div>

        {/* Instructional micro-copy */}
        <div className="mt-3.5 flex items-start gap-2.5 rounded-2xl border border-sd-border bg-sd-surface p-3 text-left">
          <ShieldCheck size={16} className="mt-0.5 shrink-0 text-sd-success" />
          <p className="text-[11px] leading-snug text-sd-ink-muted">
            <strong className="text-sd-ink">{borrowerName}</strong> can point their phone camera directly at this QR code or scan inside ShareDrobe to verify handoff.
          </p>
        </div>

        {shareNote && (
          <p className="mt-2.5 rounded-xl bg-sd-accent-soft px-3 py-2 text-center text-[11px] font-semibold text-sd-ink">
            {shareNote}
          </p>
        )}

        {/* Actions */}
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleCopyLink}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-sd-border bg-sd-surface py-2.5 text-xs font-bold text-sd-ink transition hover:bg-sd-subtle active:scale-95"
          >
            {copied ? (
              <>
                <Check size={14} className="text-sd-success" />
                <span className="text-sd-success">Link Copied!</span>
              </>
            ) : (
              <>
                <Copy size={14} className="text-sd-accent" />
                <span>Copy Handoff Link</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleShareLink}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-sd-border bg-sd-subtle py-2.5 text-xs font-bold text-sd-ink transition hover:bg-sd-surface active:scale-95"
          >
            <Share2 size={14} className="text-sd-accent" />
            <span>Share Link</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-2.5 min-h-[46px] w-full rounded-2xl bg-sd-primary py-2.5 text-xs font-bold uppercase tracking-wider text-sd-primary-fg shadow-editorial transition hover:bg-sd-primary-hover active:scale-[0.985]"
        >
          Done
        </button>
      </div>
    </div>
  );
}
