import type { LucideIcon } from "lucide-react";
import type { ComponentPropsWithRef } from "react";
import { cn } from "@/utils/cn";

/** Base input look in the Neon Atelier design system (44px+ touch target, soft stone fill lifting to surface on focus). */
export const inputBaseClassName =
  "min-h-[44px] w-full rounded-xl border border-hairline-strong bg-surface-subtle py-2.5 pr-10 pl-3.5 text-sm font-semibold text-ink transition-colors placeholder:font-medium placeholder:text-ink-muted/70 focus:border-ink focus:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/20 disabled:cursor-not-allowed disabled:opacity-60 read-only:cursor-default";

interface IconInputProps extends ComponentPropsWithRef<"input"> {
  icon: LucideIcon;
  invalid?: boolean;
}

/** Text input with a trailing lucide icon and >=44px mobile tap target. */
export default function IconInput({ icon: Icon, invalid, className, ...props }: IconInputProps) {
  return (
    <div className="relative">
      <input
        {...props}
        aria-invalid={invalid || undefined}
        className={cn(
          inputBaseClassName,
          invalid && "border-coral focus:border-coral focus-visible:ring-coral/20",
          className
        )}
      />
      <div className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-ink-muted">
        <Icon aria-hidden className="h-4 w-4" />
      </div>
    </div>
  );
}
