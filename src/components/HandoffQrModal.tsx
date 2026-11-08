"use client";

import React, { useState } from "react";
import QRCode from "react-qr-code";
import Image from "next/image";
import { X, QrCode, Clock, Check, Copy, Sparkles, ShieldCheck } from "lucide-react";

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

  if (!isOpen) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(token);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      console.warn("Failed to copy token to clipboard:", e);
    }
  };

  // Format expiration timestamp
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-midnight-slate/60 p-4 backdrop-blur-xs animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
    >
      <div
        className="relative w-full max-w-sm rounded-3xl border border-border-neutral bg-buttercream p-5 shadow-2xl animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border-neutral/60 pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-french-navy text-white">
              <QrCode size={16} />
            </span>
            <div>
              <h3
                id="qr-modal-title"
                className="font-serif text-sm font-bold text-french-navy"
              >
                Handoff QR Code
              </h3>
              <p className="font-mono text-[10px] text-muted">
                24-Hour Verified Handoff
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-chalk text-muted hover:text-midnight-slate transition"
            aria-label="Close QR Modal"
          >
            <X size={15} />
          </button>
        </div>

        {/* Garment & Borrower Context */}
        <div className="mt-3.5 flex items-center gap-3 rounded-2xl border border-border-neutral/80 bg-chalk p-2.5 shadow-2xs">
          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-border-neutral bg-buttercream">
            {itemImageUrl ? (
              <Image
                src={itemImageUrl}
                alt={itemTitle}
                fill
                unoptimized
                className="object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-buttercream text-dusty-lilac">
                <Sparkles size={16} />
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h4 className="truncate text-xs font-bold text-midnight-slate">
              {itemTitle}
            </h4>
            <p className="truncate text-[11px] font-semibold text-dusty-lilac">
              Borrower: <span className="text-french-navy font-bold">{borrowerName}</span>
            </p>
            {durationIntent && (
              <p className="truncate font-mono text-[9px] text-muted">
                Duration: {durationIntent}
                {circleName ? ` • ${circleName}` : ""}
              </p>
            )}
          </div>
        </div>

        {/* QR Code Container */}
        <div className="mt-4 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border-strong bg-chalk p-4 shadow-inner">
          <div className="rounded-xl border border-border-neutral bg-white p-3 shadow-md">
            <QRCode
              value={token}
              size={180}
              bgColor="#FFFFFF"
              fgColor="#1D2A44"
              level="M"
            />
          </div>

          {/* 24-Hour Expiration Badge */}
          <div className="mt-3 flex items-center gap-1.5 rounded-full border border-dusty-lilac/30 bg-dusty-lilac/10 px-3 py-1 text-[11px] font-bold text-french-navy">
            <Clock size={12} className="text-dusty-lilac" />
            <span>Valid until {formattedExpiry}</span>
          </div>
        </div>

        {/* Instructional micro-copy */}
        <div className="mt-3.5 flex items-start gap-2 rounded-xl bg-chalk/60 p-2.5 text-left border border-border-neutral/60">
          <ShieldCheck size={16} className="shrink-0 text-dusty-lilac mt-0.5" />
          <p className="text-[11px] text-muted leading-tight">
            Have <span className="font-bold text-midnight-slate">{borrowerName}</span> scan
            this QR code on their phone using the Contextual Scanner in Sharedrobe to confirm handoff.
          </p>
        </div>

        {/* Actions */}
        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="flex-1 flex items-center justify-center gap-1.5 rounded-xl border border-border-neutral bg-chalk py-2.5 text-xs font-bold text-french-navy transition hover:bg-buttercream active:scale-98"
          >
            {copied ? (
              <>
                <Check size={13} className="text-emerald-600" />
                <span className="text-emerald-600">Copied!</span>
              </>
            ) : (
              <>
                <Copy size={13} />
                <span>Copy Token</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl bg-french-navy py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-french-navy-hover active:scale-98"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
