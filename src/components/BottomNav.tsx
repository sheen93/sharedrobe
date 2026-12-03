"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Shirt, Users, User } from "lucide-react";
import { cn } from "@/utils/cn";

interface BottomNavProps {
  className?: string;
}

export default function BottomNav({ className }: BottomNavProps) {
  const pathname = usePathname();

  const isMyDrobe =
    pathname === "/" ||
    pathname.startsWith("/items") ||
    pathname.startsWith("/outfits");
  const isProfile = pathname.startsWith("/profile");
  const isShareDrobe = pathname.startsWith("/sharedrobe");

  return (
    <nav
      aria-label="Main Navigation"
      className={cn(
        "sticky bottom-0 z-30 mt-auto flex w-full items-center justify-between gap-2 border-t border-hairline/90 bg-canvas/92 px-4 pt-2 pb-safe backdrop-blur-xl sm:rounded-b-[35px]",
        className
      )}
    >
      {/* Nav 1: MyDrobe */}
      <Link
        href="/"
        className={cn(
          "flex min-h-[44px] flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl px-3 py-1.5 transition-all active:scale-95",
          isMyDrobe
            ? "bg-ink text-white shadow-card"
            : "text-ink-muted hover:bg-surface-subtle hover:text-ink"
        )}
      >
        <Shirt className="h-4 w-4 stroke-[2.3]" />
        <span
          className={cn(
            "text-[10px] tracking-tight",
            isMyDrobe ? "font-bold" : "font-semibold"
          )}
        >
          MyDrobe
        </span>
      </Link>

      {/* Nav 2: ShareDrobe */}
      <Link
        href="/sharedrobe"
        className={cn(
          "flex min-h-[44px] flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl px-3 py-1.5 transition-all active:scale-95",
          isShareDrobe
            ? "bg-ink text-white shadow-card"
            : "text-ink-muted hover:bg-surface-subtle hover:text-ink"
        )}
      >
        <Users className="h-4 w-4 stroke-[2.3]" />
        <span
          className={cn(
            "text-[10px] tracking-tight",
            isShareDrobe ? "font-bold" : "font-semibold"
          )}
        >
          ShareDrobe
        </span>
      </Link>

      {/* Nav 3: Profile */}
      <Link
        href="/profile"
        className={cn(
          "flex min-h-[44px] flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl px-3 py-1.5 transition-all active:scale-95",
          isProfile
            ? "bg-ink text-white shadow-card"
            : "text-ink-muted hover:bg-surface-subtle hover:text-ink"
        )}
      >
        <User className="h-4 w-4 stroke-[2.3]" />
        <span
          className={cn(
            "text-[10px] tracking-tight",
            isProfile ? "font-bold" : "font-semibold"
          )}
        >
          Profile
        </span>
      </Link>
    </nav>
  );
}
