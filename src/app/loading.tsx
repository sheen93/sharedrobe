export default function MyDrobeLoading() {
  return (
    <div className="flex min-h-dvh flex-col items-center bg-backdrop sm:py-6">
      <main className="relative flex w-full max-w-md flex-1 flex-col justify-between bg-canvas sm:rounded-[36px] sm:border sm:border-hairline sm:shadow-[0_24px_80px_-20px_rgba(23,20,26,0.18)]">
        <div className="flex-1 px-4 pt-4 pb-8 sm:px-5 sm:pt-5">
          {/* Header skeleton */}
          <div className="flex items-center justify-between border-b border-hairline px-1 pb-3.5">
            <div className="space-y-1.5">
              <div className="h-3 w-24 animate-pulse rounded-md bg-surface-subtle" />
              <div className="h-7 w-32 animate-pulse rounded-xl bg-surface-subtle" />
            </div>
            <div className="h-11 w-11 animate-pulse rounded-2xl bg-surface-subtle" />
          </div>

          {/* Segmented tabs skeleton */}
          <div className="mt-3.5 grid h-12 grid-cols-2 gap-1.5 rounded-2xl border border-hairline bg-surface-subtle p-1">
            <div className="animate-pulse rounded-xl bg-surface" />
            <div className="animate-pulse rounded-xl bg-surface/50" />
          </div>

          {/* Lookbook CTA skeleton */}
          <div className="mt-3.5 h-[66px] w-full animate-pulse rounded-[22px] border border-hairline bg-surface" />

          {/* Category pills + Search + Filter bar */}
          <div className="mt-3.5 flex gap-1.5 overflow-hidden">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="h-9 w-16 shrink-0 animate-pulse rounded-xl bg-surface"
              />
            ))}
          </div>
          <div className="mt-3 h-11 w-full animate-pulse rounded-2xl border border-hairline bg-surface" />
          <div className="mt-2.5 h-11 w-full animate-pulse rounded-2xl border border-hairline bg-surface-subtle" />

          {/* 2-col Portrait Garment Grid Skeleton */}
          <div className="mt-3 grid grid-cols-2 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="overflow-hidden rounded-[20px] border border-hairline bg-surface shadow-card"
              >
                <div className="aspect-[3/4] w-full animate-pulse bg-surface-subtle" />
                <div className="space-y-2 p-3">
                  <div className="h-3.5 w-3/4 animate-pulse rounded bg-surface-subtle" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-surface-subtle" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Docked Bottom Nav Placeholder */}
        <div className="sticky bottom-0 z-30 mt-auto flex w-full items-center justify-between gap-2 border-t border-hairline bg-canvas px-4 pt-2 pb-safe sm:rounded-b-[35px]">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-11 flex-1 animate-pulse rounded-2xl bg-surface-subtle"
            />
          ))}
        </div>
      </main>
    </div>
  );
}
