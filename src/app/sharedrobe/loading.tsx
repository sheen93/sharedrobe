export default function SharedrobeLoading() {
  return (
    <div className="flex min-h-dvh flex-col items-center bg-sd-subtle sm:py-6">
      <main className="relative flex w-full max-w-md flex-1 flex-col justify-between bg-sd-canvas sm:rounded-[36px] sm:border sm:border-sd-border sm:shadow-[0_24px_80px_-20px_rgb(var(--sd-shadow-rgb)/0.18)]">
        <div className="flex-1 px-4 pt-4 pb-8 sm:px-5 sm:pt-5">
          {/* Header skeleton */}
          <div className="flex items-center justify-between border-b border-hairline px-1 pb-3.5">
            <div className="space-y-1.5">
              <div className="h-3 w-24 animate-pulse rounded-md bg-surface-subtle" />
              <div className="h-7 w-36 animate-pulse rounded-xl bg-surface-subtle" />
            </div>
            <div className="h-11 w-11 animate-pulse rounded-2xl bg-surface-subtle" />
          </div>

          {/* 3 Navigation tabs */}
          <div className="mt-3.5 grid h-12 grid-cols-3 gap-1.5 rounded-2xl border border-hairline bg-surface-subtle p-1">
            <div className="animate-pulse rounded-xl bg-surface" />
            <div className="animate-pulse rounded-xl bg-surface/50" />
            <div className="animate-pulse rounded-xl bg-surface/50" />
          </div>

          {/* Circle Cards Skeleton */}
          <div className="mt-4 space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="overflow-hidden rounded-[24px] border border-hairline bg-surface p-4 shadow-card"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="space-y-2 flex-1">
                    <div className="h-4 w-2/3 animate-pulse rounded bg-surface-subtle" />
                    <div className="h-3 w-1/2 animate-pulse rounded bg-surface-subtle" />
                  </div>
                  <div className="h-9 w-16 animate-pulse rounded-xl bg-surface-subtle" />
                </div>
                <div className="mt-3.5 flex items-center justify-between border-t border-hairline pt-2.5">
                  <div className="flex -space-x-1.5">
                    {Array.from({ length: 3 }).map((__, j) => (
                      <div
                        key={j}
                        className="h-7 w-7 animate-pulse rounded-full border-2 border-surface bg-surface-subtle"
                      />
                    ))}
                  </div>
                  <div className="flex gap-1.5">
                    <div className="h-8 w-8 animate-pulse rounded-lg bg-surface-subtle" />
                    <div className="h-8 w-8 animate-pulse rounded-lg bg-surface-subtle" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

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
