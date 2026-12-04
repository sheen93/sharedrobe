export default function ItemDetailLoading() {
  return (
    <div className="flex min-h-dvh flex-col items-center bg-sd-subtle sm:py-6">
      <main className="relative flex w-full max-w-md flex-1 flex-col justify-between bg-sd-canvas sm:rounded-[36px] sm:border sm:border-sd-border sm:shadow-[0_24px_80px_-20px_rgb(var(--sd-shadow-rgb)/0.18)]">
        <div className="flex-1 px-4 pt-4 pb-8 sm:px-5 sm:pt-5">
          {/* Header skeleton */}
          <div className="flex items-center justify-between gap-2 border-b border-sd-border px-1 pt-1 pb-3.5">
            <div className="flex items-center gap-2.5 flex-1">
              <div className="h-11 w-11 shrink-0 animate-pulse rounded-2xl bg-sd-surface" />
              <div className="space-y-1.5 flex-1">
                <div className="h-3 w-24 animate-pulse rounded bg-sd-subtle" />
                <div className="h-6 w-40 animate-pulse rounded-xl bg-sd-subtle" />
              </div>
            </div>
            <div className="flex gap-1.5">
              <div className="h-11 w-11 animate-pulse rounded-2xl bg-sd-surface" />
              <div className="h-8 w-16 animate-pulse rounded-xl bg-sd-subtle" />
            </div>
          </div>

          {/* Hero Garment Photo Skeleton */}
          <div className="mt-4 overflow-hidden rounded-[26px] border border-sd-border bg-sd-surface shadow-card">
            <div className="aspect-[4/5] w-full animate-pulse bg-sd-subtle" />
          </div>

          {/* Status & Tags Cards Skeleton */}
          <div className="mt-4 space-y-4">
            <div className="h-36 w-full animate-pulse rounded-[22px] border border-sd-border bg-sd-surface shadow-card" />
            <div className="h-28 w-full animate-pulse rounded-[22px] border border-sd-border bg-sd-surface shadow-card" />
            <div className="h-44 w-full animate-pulse rounded-[24px] border border-sd-border bg-sd-surface shadow-card" />
          </div>
        </div>

        <div className="sticky bottom-0 z-30 mt-auto flex w-full items-center justify-between gap-2 border-t border-sd-border bg-sd-canvas px-4 pt-2 pb-safe sm:rounded-b-[35px]">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-11 flex-1 animate-pulse rounded-2xl bg-sd-subtle"
            />
          ))}
        </div>
      </main>
    </div>
  );
}
