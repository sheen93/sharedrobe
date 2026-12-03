import { AlertCircle, CheckCircle2 } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

interface FormMessageProps {
  tone: "error" | "success";
  children: ReactNode;
  className?: string;
}

/** Inline form-level banner. Errors are announced assertively, success politely. */
export default function FormMessage({ tone, children, className }: FormMessageProps) {
  const isError = tone === "error";
  const Icon = isError ? AlertCircle : CheckCircle2;

  return (
    <div
      role={isError ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2.5 rounded-2xl border px-3.5 py-3 text-xs font-semibold shadow-2xs",
        isError
          ? "border-coral/30 bg-coral-soft text-coral"
          : "border-accent/30 bg-accent-soft text-ink",
        className
      )}
    >
      <Icon
        aria-hidden
        className={cn("mt-0.5 h-4 w-4 shrink-0", isError ? "text-coral" : "text-accent")}
      />
      <span className="leading-relaxed">{children}</span>
    </div>
  );
}
