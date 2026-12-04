import type { ReactNode } from "react";

interface ScreenHeaderProps {
  /** Uppercase label breadcrumb, e.g. `Personal Closet`. */
  meta: string;
  title: string;
  /** Optional right-aligned slot (action button or badge). */
  action?: ReactNode;
}

/** Editorial Neon screen header with Fraunces display title and crisp meta eyebrow. */
export default function ScreenHeader({ meta, title, action }: ScreenHeaderProps) {
  return (
    <header className="flex items-center justify-between gap-3 border-b border-sd-border px-1 pt-1 pb-4">
      <div className="min-w-0">
        <p className="text-[11px] font-extrabold uppercase tracking-widest text-sd-accent-fg">
          {meta}
        </p>
        <h1 className="mt-0.5 truncate font-display text-[26px] font-bold leading-tight tracking-tight text-sd-ink">
          {title}
        </h1>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </header>
  );
}
