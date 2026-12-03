"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Shirt, Users, User } from "lucide-react";
import { cn } from "@/utils/cn";

interface BottomNavProps {
  className?: string;
}

export default function BottomNav({ className }: BottomNavProps) {
  const pathname = usePathname();
  const [pendingNav, setPendingNav] = useState<{
    from: string;
    target: string;
  } | null>(null);

  const activePath =
    pendingNav && pendingNav.from === pathname ? pendingNav.target : pathname;

  const isMyDrobe =
    activePath === "/" ||
    activePath.startsWith("/items") ||
    activePath.startsWith("/outfits");
  const isProfile = activePath.startsWith("/profile");
  const isShareDrobe = activePath.startsWith("/sharedrobe");

  const handleTabPress = (target: string) => {
    if (pathname !== target) {
      setPendingNav({ from: pathname, target });
    }
  };

  return (
    <nav
      aria-label="Main Navigation"
      className={cn(
        "sticky bottom-0 z-30 mt-auto flex w-full items-center justify-between gap-2 border-t border-hairline/90 bg-canvas/96 px-4 pt-2 pb-safe sm:rounded-b-[35px]",
        className
      )}
    >
      {/* Nav 1: MyDrobe */}
      <Link
        href="/"
        prefetch={true}
        onClick={() => handleTabPress("/")}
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
        prefetch={true}
        onClick={() => handleTabPress("/sharedrobe")}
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
        prefetch={true}
        onClick={() => handleTabPress("/profile")}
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
