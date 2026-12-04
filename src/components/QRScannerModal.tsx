"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Html5Qrcode } from "html5-qrcode";
import confetti from "canvas-confetti";
import {
  X,
  ScanLine,
  Camera,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  Keyboard,
} from "lucide-react";
import { verifyQrHandoff } from "@/app/sharedrobe/actions";
import { extractHandoffToken } from "@/app/sharedrobe/constants";

export interface QRScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (result: {
    requestId: string;
    itemId: string;
    circleId: string;
  }) => void;
  contextTitle?: string;
}

const SCANNER_ELEMENT_ID = "sharedrobe-qr-reader";

function stopMediaStreamTracks() {
  if (typeof document === "undefined") return;
  const container = document.getElementById(SCANNER_ELEMENT_ID);
  if (!container) return;
  const videos = container.querySelectorAll("video");
  videos.forEach((video) => {
    const stream = video.srcObject as MediaStream | null;
    if (stream && typeof stream.getTracks === "function") {
      stream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignore track stop failure
        }
      });
    }
    video.srcObject = null;
  });
}

export default function QRScannerModal({
  isOpen,
  onClose,
  onSuccess,
  contextTitle = "Scan Handoff QR",
}: QRScannerModalProps) {
  const [isVerifying, setIsVerifying] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [verificationError, setVerificationError] = useState<string | null>(null);
  const [verifiedSuccess, setVerifiedSuccess] = useState<string | null>(null);
  const [showManualInput, setShowManualInput] = useState(false);
  const [manualToken, setManualToken] = useState("");

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const isScanningRef = useRef(false);

  const handleVerifyToken = useCallback(
    async (rawScannedValue: string) => {
      const trimmed = rawScannedValue.trim();
      const extracted = extractHandoffToken(trimmed) ?? trimmed;

      if (!extracted) {
        setVerificationError(
          "Could not read a valid handoff token from this QR code. Please try again or paste the handoff link."
        );
        return;
      }

      setIsVerifying(true);
      setVerificationError(null);

      try {
        const res = await verifyQrHandoff(extracted);

        if (!res.success) {
          setVerificationError(res.error || "Failed to verify QR handoff.");
          setIsVerifying(false);
          return;
        }

        try {
          const rootStyle =
            typeof window !== "undefined"
              ? getComputedStyle(document.documentElement)
              : null;
          const confettiColors = rootStyle
            ? [
                rootStyle.getPropertyValue("--sd-primary").trim() || "#1F4037",
                rootStyle.getPropertyValue("--sd-accent").trim() || "#C85A32",
                rootStyle.getPropertyValue("--sd-success").trim() || "#2E7D5B",
                rootStyle.getPropertyValue("--sd-spark").trim() || "#D99B38",
              ]
            : ["#1F4037", "#C85A32", "#2E7D5B", "#D99B38"];
          confetti({
            particleCount: 90,
            spread: 70,
            origin: { y: 0.6 },
            colors: confettiColors,
          });
        } catch {
          // Ignore confetti error
        }

        setVerifiedSuccess(res.message);
        setIsVerifying(false);

        if (res.data && onSuccess) {
          onSuccess(res.data);
        }
      } catch (err) {
        console.error("[QRScannerModal] Verification exception:", err);
        setVerificationError(
          "An unexpected error occurred while verifying handoff."
        );
        setIsVerifying(false);
      }
    },
    [onSuccess]
  );

  // Initialize and guarantee cleanup of html5-qrcode + underlying camera tracks
  useEffect(() => {
    if (!isOpen || showManualInput || verifiedSuccess) return;

    let cancelled = false;

    const teardownScanner = async () => {
      isScanningRef.current = false;
      const instance = scannerRef.current;
      scannerRef.current = null;
      if (instance) {
        try {
          if (instance.isScanning) {
            await instance.stop();
          }
        } catch {
          // Ignore stop warnings
        }
        try {
          instance.clear();
        } catch {
          // Ignore clear warnings
        }
      }
      stopMediaStreamTracks();
    };

    const startScanner = async () => {
      setCameraError(null);
      setVerificationError(null);

      await new Promise((r) => setTimeout(r, 150));
      if (cancelled) return;

      const element = document.getElementById(SCANNER_ELEMENT_ID);
      if (!element) return;

      try {
        const qrCodeScanner = new Html5Qrcode(SCANNER_ELEMENT_ID);
        scannerRef.current = qrCodeScanner;

        await qrCodeScanner.start(
          { facingMode: "environment" },
          {
            fps: 10,
            qrbox: { width: 220, height: 220 },
            aspectRatio: 1.0,
          },
          async (decodedText) => {
            if (!isScanningRef.current || cancelled) return;
            isScanningRef.current = false;

            if (typeof navigator !== "undefined" && navigator.vibrate) {
              try {
                navigator.vibrate(50);
              } catch {
                // Ignore vibration failure
              }
            }

            await teardownScanner();
            void handleVerifyToken(decodedText);
          },
          () => {
            // Silent no-QR-yet frame callback
          }
        );

        if (cancelled) {
          await teardownScanner();
          return;
        }

        isScanningRef.current = true;
      } catch (err: unknown) {
        stopMediaStreamTracks();
        if (cancelled) return;
        console.warn("[QRScannerModal] Camera initialization error:", err);
        const errMessage =
          err instanceof Error
            ? err.message
            : "Camera permission denied or camera device unavailable.";
        setCameraError(
          errMessage.includes("Permission") || errMessage.includes("NotAllowed")
            ? "Camera permission was denied. Please allow camera access in browser settings, or paste the handoff link/token manually."
            : "Unable to access camera on this device. You can paste the handoff link or token manually below."
        );
      }
    };

    void startScanner();

    return () => {
      cancelled = true;
      void teardownScanner();
    };
  }, [isOpen, showManualInput, verifiedSuccess, handleVerifyToken]);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void handleVerifyToken(manualToken);
  };

  const handleResetScanner = () => {
    setVerificationError(null);
    setCameraError(null);
    setVerifiedSuccess(null);
    setShowManualInput(false);
    setManualToken("");
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-sd-ink/65 p-0 backdrop-blur-xs sm:items-center sm:p-4 animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-scanner-title"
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
              <ScanLine size={18} className="text-sd-accent" />
            </span>
            <div>
              <h3
                id="qr-scanner-title"
                className="font-display text-base font-bold text-sd-ink"
              >
                {contextTitle}
              </h3>
              <p className="font-mono text-[10px] font-semibold text-sd-ink-muted">
                Scan Lender&apos;s QR Code or Deep Link
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-2xl border border-sd-border bg-sd-surface text-sd-ink-muted transition hover:text-sd-ink"
            aria-label="Close Scanner"
          >
            <X size={16} />
          </button>
        </div>

        {/* Content Body */}
        <div className="mt-4">
          {/* STATE 1: Verified Success with Confetti */}
          {verifiedSuccess ? (
            <div className="flex flex-col items-center justify-center py-6 text-center animate-in zoom-in-95 duration-200">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-sd-success-soft text-sd-success shadow-card">
                <CheckCircle2 size={36} />
              </div>
              <h4 className="mt-3 font-display text-xl font-bold text-sd-ink">
                Handoff Verified!
              </h4>
              <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-sd-ink-muted">
                {verifiedSuccess}
              </p>

              <button
                type="button"
                onClick={onClose}
                className="mt-5 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-sd-primary py-2.5 text-xs font-bold uppercase tracking-wider text-sd-primary-fg shadow-editorial transition hover:bg-sd-primary-hover active:scale-98"
              >
                <Sparkles size={14} className="text-sd-accent" />
                <span>Done</span>
              </button>
            </div>
          ) : isVerifying ? (
            /* STATE 2: Verifying Cryptographic Token */
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <Loader2 size={36} className="animate-spin text-sd-accent" />
              <h4 className="mt-3 font-display text-base font-bold text-sd-ink">
                Verifying Handoff...
              </h4>
              <p className="mt-1 font-mono text-[11px] text-sd-ink-muted">
                Validating 24-hour cryptographic signature
              </p>
            </div>
          ) : verificationError ? (
            /* STATE 3: Verification Error */
            <div className="flex flex-col items-center justify-center py-6 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sd-accent-soft text-sd-accent shadow-card">
                <AlertTriangle size={24} />
              </div>
              <h4 className="mt-3 font-display text-lg font-bold text-sd-ink">
                Handoff Failed
              </h4>
              <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-sd-accent">
                {verificationError}
              </p>

              <div className="mt-5 flex w-full gap-2">
                <button
                  type="button"
                  onClick={handleResetScanner}
                  className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-2xl bg-sd-primary py-2.5 text-xs font-bold text-sd-primary-fg shadow-card transition hover:bg-sd-primary-hover active:scale-98"
                >
                  <RotateCcw size={13} />
                  <span>Scan Again</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] rounded-2xl border border-sd-border bg-sd-subtle px-4 py-2.5 text-xs font-bold text-sd-ink-muted transition hover:text-sd-ink"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : showManualInput ? (
            /* STATE 4: Manual Token or Handoff URL Fallback */
            <form onSubmit={handleManualSubmit} className="py-2">
              <p className="text-xs leading-relaxed text-sd-ink-muted">
                Paste the 24-hour handoff link or token shared from the lender&apos;s phone:
              </p>
              <textarea
                value={manualToken}
                onChange={(e) => setManualToken(e.target.value)}
                placeholder="https://.../handoff?token=... or paste raw token"
                rows={3}
                required
                className="mt-2.5 w-full rounded-2xl border border-sd-border-strong bg-sd-surface p-3 font-mono text-[11px] text-sd-ink focus:border-sd-primary focus:outline-hidden"
              />

              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowManualInput(false)}
                  className="min-h-[44px] flex-1 rounded-2xl border border-sd-border bg-sd-subtle py-2 text-xs font-bold text-sd-ink-muted transition hover:text-sd-ink"
                >
                  Use Camera
                </button>
                <button
                  type="submit"
                  disabled={!manualToken.trim()}
                  className="min-h-[44px] flex-1 rounded-2xl bg-sd-primary py-2 text-xs font-bold text-sd-primary-fg shadow-card transition hover:bg-sd-primary-hover active:scale-98 disabled:opacity-50"
                >
                  Verify Handoff
                </button>
              </div>
            </form>
          ) : (
            /* STATE 5: Active Camera Viewfinder */
            <div>
              {cameraError ? (
                <div className="rounded-2xl border border-sd-border bg-sd-surface p-4 text-center shadow-card">
                  <Camera size={26} className="mx-auto text-sd-accent" />
                  <p className="mt-2 text-xs font-bold text-sd-ink">
                    Camera Unavailable
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-sd-ink-muted">
                    {cameraError}
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowManualInput(true)}
                    className="mt-3.5 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-sd-primary px-3.5 py-2 font-mono text-xs font-bold text-sd-primary-fg shadow-2xs"
                  >
                    <Keyboard size={13} />
                    <span>Enter Link / Token Manually</span>
                  </button>
                </div>
              ) : (
                <div className="relative overflow-hidden rounded-[22px] border-2 border-sd-border bg-sd-ink shadow-inner">
                  <div
                    id={SCANNER_ELEMENT_ID}
                    className="aspect-square w-full overflow-hidden"
                  />

                  {/* Targeting overlay frame */}
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
                    <div className="relative h-48 w-48 rounded-2xl border-2 border-sd-accent/80 shadow-2xs">
                      <span className="absolute -top-1 -left-1 h-4 w-4 rounded-tl-sm border-t-4 border-l-4 border-white" />
                      <span className="absolute -top-1 -right-1 h-4 w-4 rounded-tr-sm border-t-4 border-r-4 border-white" />
                      <span className="absolute -bottom-1 -left-1 h-4 w-4 rounded-bl-sm border-b-4 border-l-4 border-white" />
                      <span className="absolute -bottom-1 -right-1 h-4 w-4 rounded-br-sm border-b-4 border-r-4 border-white" />
                    </div>
                  </div>
                </div>
              )}

              {!cameraError && (
                <div className="mt-3 flex items-center justify-between text-[11px] text-sd-ink-muted">
                  <span className="truncate">
                    Align QR code within the frame
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowManualInput(true)}
                    className="min-h-[36px] shrink-0 px-1 font-mono font-bold text-sd-accent underline underline-offset-2 transition hover:text-sd-ink"
                  >
                    Manual Code
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
