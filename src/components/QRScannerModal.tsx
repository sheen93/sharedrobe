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
    async (tokenString: string) => {
      const trimmed = tokenString.trim();
      if (!trimmed) {
        setVerificationError("Empty QR code scanned. Please try again.");
        return;
      }

      setIsVerifying(true);
      setVerificationError(null);

      try {
        const res = await verifyQrHandoff(trimmed);

        if (!res.success) {
          setVerificationError(res.error || "Failed to verify QR handoff.");
          setIsVerifying(false);
          return;
        }

        // Success confetti burst
        try {
          confetti({
            particleCount: 90,
            spread: 70,
            origin: { y: 0.6 },
            colors: ["#1D2A44", "#9683B8", "#10B981", "#F59E0B"],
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

  // Initialize and teardown html5-qrcode
  useEffect(() => {
    if (!isOpen || showManualInput || verifiedSuccess) return;

    let mounted = true;
    const scannerElementId = "sharedrobe-qr-reader";

    const startScanner = async () => {
      // Clear previous error
      setCameraError(null);
      setVerificationError(null);

      // Brief pause to ensure DOM element is mounted
      await new Promise((r) => setTimeout(r, 150));
      if (!mounted) return;

      const element = document.getElementById(scannerElementId);
      if (!element) return;

      try {
        const qrCodeScanner = new Html5Qrcode(scannerElementId);
        scannerRef.current = qrCodeScanner;

        await qrCodeScanner.start(
          { facingMode: "environment" },
          {
            fps: 10,
            qrbox: { width: 220, height: 220 },
            aspectRatio: 1.0,
          },
          async (decodedText) => {
            if (!isScanningRef.current) return;
            isScanningRef.current = false;

            // Trigger light vibration if supported
            if (typeof navigator !== "undefined" && navigator.vibrate) {
              try {
                navigator.vibrate(50);
              } catch {
                // Ignore vibration failure
              }
            }

            try {
              await qrCodeScanner.stop();
            } catch {
              // Ignore stop warning
            }

            handleVerifyToken(decodedText);
          },
          () => {
            // Frame parsing callback (no QR detected yet) - silent
          }
        );

        isScanningRef.current = true;
      } catch (err: unknown) {
        console.warn("[QRScannerModal] Camera initialization error:", err);
        const errMessage =
          err instanceof Error
            ? err.message
            : "Camera permission denied or camera device unavailable.";
        setCameraError(
          errMessage.includes("Permission") || errMessage.includes("NotAllowed")
            ? "Camera permission was denied. Please allow camera access in browser settings, or enter the token manually."
            : "Unable to access camera on this device. You can paste the QR token manually below."
        );
      }
    };

    startScanner();

    return () => {
      mounted = false;
      isScanningRef.current = false;
      if (scannerRef.current) {
        try {
          if (scannerRef.current.isScanning) {
            scannerRef.current.stop().catch(() => {});
          }
          scannerRef.current.clear();
        } catch {
          // Ignore cleanup errors
        }
        scannerRef.current = null;
      }
    };
  }, [isOpen, showManualInput, verifiedSuccess, handleVerifyToken]);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleVerifyToken(manualToken);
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-midnight-slate/70 p-4 backdrop-blur-xs animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-scanner-title"
    >
      <div
        className="relative w-full max-w-sm rounded-3xl border border-border-neutral bg-buttercream p-5 shadow-2xl animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border-neutral/60 pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-french-navy text-white">
              <ScanLine size={16} />
            </span>
            <div>
              <h3
                id="qr-scanner-title"
                className="font-serif text-sm font-bold text-french-navy"
              >
                {contextTitle}
              </h3>
              <p className="font-mono text-[10px] text-muted">
                Scan Lender&apos;s QR Code
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-chalk text-muted hover:text-midnight-slate transition"
            aria-label="Close Scanner"
          >
            <X size={15} />
          </button>
        </div>

        {/* Content Body */}
        <div className="mt-4">
          {/* STATE 1: Verified Success with Confetti */}
          {verifiedSuccess ? (
            <div className="flex flex-col items-center justify-center py-6 text-center animate-in zoom-in-95 duration-200">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 shadow-sm animate-bounce">
                <CheckCircle2 size={36} />
              </div>
              <h4 className="mt-3 font-serif text-base font-bold text-french-navy">
                Handoff Verified!
              </h4>
              <p className="mt-1 text-xs text-muted max-w-xs leading-relaxed">
                {verifiedSuccess}
              </p>

              <button
                type="button"
                onClick={onClose}
                className="mt-5 w-full flex items-center justify-center gap-2 rounded-xl bg-french-navy py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-french-navy-hover active:scale-98"
              >
                <Sparkles size={14} className="text-dusty-lilac" />
                <span>Done</span>
              </button>
            </div>
          ) : isVerifying ? (
            /* STATE 2: Verifying Cryptographic Token */
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <Loader2 size={36} className="animate-spin text-french-navy" />
              <h4 className="mt-3 text-sm font-bold text-french-navy">
                Verifying Handoff Token...
              </h4>
              <p className="mt-1 font-mono text-[11px] text-muted">
                Validating cryptographic 24-hr signature
              </p>
            </div>
          ) : verificationError ? (
            /* STATE 3: Verification Error */
            <div className="flex flex-col items-center justify-center py-6 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-600 shadow-sm">
                <AlertTriangle size={26} />
              </div>
              <h4 className="mt-3 font-serif text-sm font-bold text-rose-800">
                Handoff Failed
              </h4>
              <p className="mt-1 text-xs text-rose-700 max-w-xs leading-relaxed">
                {verificationError}
              </p>

              <div className="mt-5 flex w-full gap-2">
                <button
                  type="button"
                  onClick={handleResetScanner}
                  className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-french-navy py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-french-navy-hover active:scale-98"
                >
                  <RotateCcw size={13} />
                  <span>Scan Again</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-border-neutral bg-chalk px-4 py-2.5 text-xs font-bold text-muted hover:text-midnight-slate transition"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : showManualInput ? (
            /* STATE 4: Manual Token Fallback */
            <form onSubmit={handleManualSubmit} className="py-2">
              <p className="text-xs text-muted leading-relaxed">
                Paste the 24-hour handoff token string generated on the lender&apos;s phone:
              </p>
              <textarea
                value={manualToken}
                onChange={(e) => setManualToken(e.target.value)}
                placeholder="Paste token string here..."
                rows={3}
                required
                className="mt-2 w-full rounded-xl border border-border-neutral bg-chalk p-2.5 font-mono text-[11px] text-midnight-slate focus:border-french-navy focus:outline-hidden"
              />

              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowManualInput(false)}
                  className="flex-1 rounded-xl border border-border-neutral bg-chalk py-2 text-xs font-bold text-muted hover:text-midnight-slate transition"
                >
                  Use Camera
                </button>
                <button
                  type="submit"
                  disabled={!manualToken.trim()}
                  className="flex-1 rounded-xl bg-french-navy py-2 text-xs font-bold text-white shadow-xs transition hover:bg-french-navy-hover active:scale-98 disabled:opacity-50"
                >
                  Verify Token
                </button>
              </div>
            </form>
          ) : (
            /* STATE 5: Active Camera Viewfinder */
            <div>
              {cameraError ? (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-center">
                  <Camera size={24} className="mx-auto text-amber-600" />
                  <p className="mt-2 text-xs font-semibold text-amber-800">
                    Camera Unavailable
                  </p>
                  <p className="mt-1 text-[11px] text-amber-700">
                    {cameraError}
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowManualInput(true)}
                    className="mt-3.5 inline-flex items-center gap-1.5 rounded-xl bg-french-navy px-3 py-1.5 font-mono text-xs font-bold text-white shadow-2xs"
                  >
                    <Keyboard size={13} />
                    <span>Enter Token Manually</span>
                  </button>
                </div>
              ) : (
                <div className="relative overflow-hidden rounded-2xl border-2 border-border-neutral bg-black shadow-inner">
                  {/* html5-qrcode viewfinder mount container */}
                  <div
                    id="sharedrobe-qr-reader"
                    className="w-full aspect-square overflow-hidden"
                  />

                  {/* Targeting overlay frame */}
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
                    <div className="relative h-48 w-48 rounded-2xl border-2 border-dusty-lilac/70 shadow-2xs">
                      {/* Corner accents */}
                      <span className="absolute -top-1 -left-1 h-4 w-4 border-t-4 border-l-4 border-white rounded-tl-sm" />
                      <span className="absolute -top-1 -right-1 h-4 w-4 border-t-4 border-r-4 border-white rounded-tr-sm" />
                      <span className="absolute -bottom-1 -left-1 h-4 w-4 border-b-4 border-l-4 border-white rounded-bl-sm" />
                      <span className="absolute -bottom-1 -right-1 h-4 w-4 border-b-4 border-r-4 border-white rounded-br-sm" />
                    </div>
                  </div>
                </div>
              )}

              {/* Viewfinder instructions & manual fallback */}
              {!cameraError && (
                <div className="mt-3 flex items-center justify-between text-[11px] text-muted">
                  <span className="truncate">Align QR code within the frame</span>
                  <button
                    type="button"
                    onClick={() => setShowManualInput(true)}
                    className="shrink-0 font-mono font-bold text-dusty-lilac underline hover:text-french-navy transition"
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
