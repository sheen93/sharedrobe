"use client";

import { Loader2, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { cn } from "@/utils/cn";

type Variant = "primary" | "secondary";

const VARIANT_CLASSES: Record<Variant, string> = {
  primary: "bg-sd-primary text-sd-primary-fg shadow-editorial hover:bg-sd-primary-hover",
  secondary:
    "border border-sd-border bg-sd-surface text-sd-ink shadow-card hover:border-sd-accent/50 hover:bg-sd-subtle/50",
};

interface SubmitButtonProps {
  children: ReactNode;
  pendingLabel: string;
  icon?: LucideIcon;
  variant?: Variant;
  className?: string;
}

/**
 * Full-width >=48px tactile CTA reflecting its parent form's pending state.
 */
export default function SubmitButton({
  children,
  pendingLabel,
  icon: Icon,
  variant = "primary",
  className,
}: SubmitButtonProps) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      aria-disabled={pending}
      className={cn(
        "flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-xs font-bold uppercase tracking-wider transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sd-accent focus-visible:ring-offset-2 focus-visible:ring-offset-sd-canvas active:scale-[0.985] disabled:cursor-wait disabled:opacity-70",
        VARIANT_CLASSES[variant],
        className
      )}
    >
      {pending ? (
        <>
          <Loader2 aria-hidden className="h-4 w-4 animate-spin" />
          <span>{pendingLabel}</span>
        </>
      ) : (
        <>
          {Icon ? <Icon aria-hidden className="h-4 w-4" /> : null}
          <span>{children}</span>
        </>
      )}
    </button>
  );
}
