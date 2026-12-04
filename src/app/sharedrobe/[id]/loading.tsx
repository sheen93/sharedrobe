export default function CircleDetailLoading() {
  return (
    <div className="flex min-h-dvh flex-col items-center bg-sd-subtle sm:py-6">
      <main className="relative flex w-full max-w-md flex-1 flex-col justify-between bg-sd-canvas sm:rounded-[36px] sm:border sm:border-sd-border sm:shadow-[0_24px_80px_-20px_rgb(var(--sd-shadow-rgb)/0.18)]">
        <div className="flex-1 px-4 pt-4 pb-8 sm:px-5 sm:pt-5">
          {/* Top bar */}
          <div className="flex items-center justify-between gap-2">
            <div className="h-11 w-28 animate-pulse rounded-2xl bg-surface" />
            <div className="flex gap-1.5">
              <div className="h-11 w-24 animate-pulse rounded-2xl bg-surface" />
              <div className="h-11 w-11 animate-pulse rounded-2xl bg-surface" />
            </div>
          </div>

          {/* Circle hero card */}
          <div className="mt-3.5 rounded-[26px] border border-hairline bg-surface p-4 shadow-card">
            <div className="h-3 w-24 animate-pulse rounded bg-surface-subtle" />
            <div className="mt-2 h-7 w-48 animate-pulse rounded-xl bg-surface-subtle" />
            <div className="mt-2 h-3.5 w-3/4 animate-pulse rounded bg-surface-subtle" />
            <div className="mt-3.5 grid grid-cols-2 gap-2 border-t border-hairline pt-3">
              <div className="h-9 animate-pulse rounded-xl bg-surface-subtle" />
              <div className="h-9 animate-pulse rounded-xl bg-surface-subtle" />
            </div>
          </div>

          {/* Member drawers */}
          <div className="mt-4 flex gap-2 overflow-hidden">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-[108px] w-[88px] shrink-0 animate-pulse rounded-2xl border border-hairline bg-surface"
              />
            ))}
          </div>

          {/* Search & filter */}
          <div className="mt-3.5 h-11 w-full animate-pulse rounded-2xl border border-hairline bg-surface" />
          <div className="mt-2.5 h-11 w-full animate-pulse rounded-2xl border border-hairline bg-surface-subtle" />

          {/* 2-col Garment grid */}
          <div className="mt-3 grid grid-cols-2 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="overflow-hidden rounded-[22px] border border-hairline bg-surface shadow-card"
              >
                <div className="aspect-[4/5] w-full animate-pulse bg-surface-subtle" />
                <div className="space-y-2 p-3">
                  <div className="h-3.5 w-3/4 animate-pulse rounded bg-surface-subtle" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-surface-subtle" />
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
