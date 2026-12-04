export default function ProfileLoading() {
  return (
    <div className="flex min-h-dvh flex-col items-center bg-sd-subtle sm:py-6">
      <main className="relative flex w-full max-w-md flex-1 flex-col justify-between bg-sd-canvas sm:rounded-[36px] sm:border sm:border-sd-border sm:shadow-[0_24px_80px_-20px_rgb(var(--sd-shadow-rgb)/0.18)]">
        <div className="flex-1 px-4 pt-4 pb-8 sm:px-5 sm:pt-5">
          {/* Header skeleton */}
          <div className="flex items-center justify-between border-b border-hairline px-1 pb-3.5">
            <div className="space-y-1.5">
              <div className="h-3 w-24 animate-pulse rounded-md bg-surface-subtle" />
              <div className="h-7 w-28 animate-pulse rounded-xl bg-surface-subtle" />
            </div>
            <div className="h-11 w-11 animate-pulse rounded-2xl bg-surface-subtle" />
          </div>

          {/* Profile Monogram Hero Card */}
          <div className="mt-4 flex items-center gap-3.5 rounded-[24px] border border-hairline bg-surface p-4 shadow-card">
            <div className="h-14 w-14 shrink-0 animate-pulse rounded-2xl bg-surface-subtle" />
            <div className="flex-1 space-y-2">
              <div className="h-5 w-40 animate-pulse rounded bg-surface-subtle" />
              <div className="h-3.5 w-48 animate-pulse rounded bg-surface-subtle" />
            </div>
          </div>

          {/* Display Name + Sizing + PWA Cards */}
          <div className="mt-4 space-y-4">
            <div className="h-36 w-full animate-pulse rounded-[24px] border border-hairline bg-surface shadow-card" />
            <div className="h-44 w-full animate-pulse rounded-[24px] border border-hairline bg-surface shadow-card" />
            <div className="h-32 w-full animate-pulse rounded-[24px] border border-hairline bg-surface shadow-card" />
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
