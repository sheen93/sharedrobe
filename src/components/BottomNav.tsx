"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Shirt, Users, Sparkles, User } from "lucide-react";
import { cn } from "@/utils/cn";

interface BottomNavProps {
  className?: string;
  pendingBadgeCount?: number;
}

export default function BottomNav({
  className,
  pendingBadgeCount = 0,
}: BottomNavProps) {
  const pathname = usePathname();
  const [pendingNav, setPendingNav] = useState<{
    from: string;
    target: string;
  } | null>(null);

  const activePath =
    pendingNav && pendingNav.from === pathname ? pendingNav.target : pathname;

  const isMyDrobe = activePath === "/" || activePath.startsWith("/items");
  const isShareDrobe = activePath.startsWith("/sharedrobe");
  const isStudio = activePath.startsWith("/outfits");
  const isProfile = activePath.startsWith("/profile");

  const handleTabPress = (target: string) => {
    if (pathname !== target) {
      setPendingNav({ from: pathname, target });
    }
  };

  return (
    <nav
      aria-label="Main Navigation"
      className={cn(
        "sticky bottom-0 z-30 mt-auto grid w-full grid-cols-4 items-center gap-1.5 border-t border-sd-border/90 bg-sd-canvas/96 px-3 pt-2 pb-safe sm:rounded-b-[35px]",
        className
      )}
    >
      {/* Nav 1: MyDrobe */}
      <Link
        href="/"
        prefetch={true}
        onClick={() => handleTabPress("/")}
        className={cn(
          "flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-2xl px-2 py-1.5 transition-all active:scale-95",
          isMyDrobe
            ? "bg-sd-primary text-sd-primary-fg shadow-card"
            : "text-sd-ink-muted hover:bg-sd-subtle hover:text-sd-ink"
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
          "relative flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-2xl px-2 py-1.5 transition-all active:scale-95",
          isShareDrobe
            ? "bg-sd-primary text-sd-primary-fg shadow-card"
            : "text-sd-ink-muted hover:bg-sd-subtle hover:text-sd-ink"
        )}
      >
        <div className="relative">
          <Users className="h-4 w-4 stroke-[2.3]" />
          {pendingBadgeCount > 0 && (
            <span
              aria-label={`${pendingBadgeCount} pending social requests`}
              className="absolute -top-1.5 -right-2.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-sd-accent-fg px-1 font-mono text-[9px] font-extrabold text-sd-primary-fg shadow-xs"
            >
              {pendingBadgeCount > 9 ? "9+" : pendingBadgeCount}
            </span>
          )}
        </div>
        <span
          className={cn(
            "text-[10px] tracking-tight",
            isShareDrobe ? "font-bold" : "font-semibold"
          )}
        >
          ShareDrobe
        </span>
      </Link>

      {/* Nav 3: Studio */}
      <Link
        href="/outfits/builder"
        prefetch={true}
        onClick={() => handleTabPress("/outfits/builder")}
        className={cn(
          "flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-2xl px-2 py-1.5 transition-all active:scale-95",
          isStudio
            ? "bg-sd-primary text-sd-primary-fg shadow-card"
            : "text-sd-ink-muted hover:bg-sd-subtle hover:text-sd-ink"
        )}
      >
        <Sparkles className="h-4 w-4 stroke-[2.3]" />
        <span
          className={cn(
            "text-[10px] tracking-tight",
            isStudio ? "font-bold" : "font-semibold"
          )}
        >
          Studio
        </span>
      </Link>

      {/* Nav 4: Profile */}
      <Link
        href="/profile"
        prefetch={true}
        onClick={() => handleTabPress("/profile")}
        className={cn(
          "flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-2xl px-2 py-1.5 transition-all active:scale-95",
          isProfile
            ? "bg-sd-primary text-sd-primary-fg shadow-card"
            : "text-sd-ink-muted hover:bg-sd-subtle hover:text-sd-ink"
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
