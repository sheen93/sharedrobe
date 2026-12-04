import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

interface InfoBarProps {
  icon: LucideIcon;
  label: ReactNode;
  /** Optional right-aligned monospaced detail. */
  detail?: ReactNode;
  iconClassName?: string;
  className?: string;
}

/** Compact elevated status strip under screen headers. */
export default function InfoBar({ icon: Icon, label, detail, iconClassName, className }: InfoBarProps) {
  return (
    <div
      className={cn(
        "mt-3 flex items-center justify-between gap-2 rounded-2xl border border-sd-border bg-sd-surface px-3.5 py-2.5 shadow-card",
        className
      )}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-sd-accent-soft text-sd-accent">
          <Icon aria-hidden className={cn("h-3.5 w-3.5", iconClassName)} />
        </span>
        <span className="truncate text-xs font-semibold text-sd-ink">{label}</span>
      </div>
      {detail ? <span className="shrink-0 font-mono text-[11px] font-medium text-sd-ink-muted">{detail}</span> : null}
    </div>
  );
}
