import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

interface FieldCardProps {
  label: string;
  /** id of the control this card labels. */
  htmlFor: string;
  /** Right-aligned label meta, e.g. `Required` / `Verified`. */
  meta?: string;
  metaClassName?: string;
  helper?: ReactNode;
  helperId?: string;
  error?: string;
  errorId?: string;
  children: ReactNode;
}

/**
 * Elevated surface card for form fields with accessible label, meta chip, and error ring.
 */
export default function FieldCard({
  label,
  htmlFor,
  meta,
  metaClassName,
  helper,
  helperId,
  error,
  errorId,
  children,
}: FieldCardProps) {
  return (
    <div
      className={cn(
        "rounded-[20px] border border-sd-border bg-sd-surface p-4 shadow-card transition-colors",
        error && "border-sd-accent/60 ring-2 ring-sd-accent/10"
      )}
    >
      <label
        htmlFor={htmlFor}
        className="mb-2 flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wider text-sd-ink"
      >
        <span>{label}</span>
        {meta ? (
          <span
            aria-hidden
            className={cn(
              "font-mono text-[10px] font-semibold text-sd-ink-muted",
              metaClassName
            )}
          >
            {meta}
          </span>
        ) : null}
      </label>
      {children}
      {error ? (
        <p id={errorId} className="mt-1.5 text-[11px] font-semibold text-sd-accent">
          {error}
        </p>
      ) : helper ? (
        <p id={helperId} className="mt-1.5 text-[11px] text-sd-ink-muted">
          {helper}
        </p>
      ) : null}
    </div>
  );
}
