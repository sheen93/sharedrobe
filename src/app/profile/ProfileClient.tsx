"use client";

import { useActionState, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  User,
  Mail,
  Lock,
  Save,
  ShieldCheck,
  KeyRound,
  LogOut,
  X,
  Check,
  Shirt,
  Footprints,
  Sparkles,
  Loader2,
  Ruler,
  Users,
  Layers,
  ArrowUpRight,
  Smartphone,
  Download,
  CheckCircle2,
  Share,
} from "lucide-react";
import ScreenHeader from "@/components/ui/ScreenHeader";
import FieldCard from "@/components/ui/FieldCard";
import IconInput from "@/components/ui/IconInput";
import SubmitButton from "@/components/ui/SubmitButton";
import FormMessage from "@/components/ui/FormMessage";
import BottomNav from "@/components/BottomNav";
import ThemeSwitcher from "@/components/ThemeSwitcher";
import { usePwaInstall } from "@/hooks/usePwaInstall";
import { updateProfile, updatePassword, signOut, updateUserSizes } from "./actions";
import { createInitialFormState } from "@/utils/auth/form-state";
import { cn } from "@/utils/cn";

const InstallPwaSheet = dynamic(
  () => import("@/components/InstallPwaSheet"),
  { ssr: false }
);

export interface ProfileClosetStats {
  totalItems: number;
  lentOutItems: number;
  circlesCount: number;
  outfitsCount: number;
}

interface ProfileClientProps {
  initialFullName: string;
  email: string;
  updatedAt?: string;
  initialTopSize?: string;
  initialBottomSize?: string;
  initialShoeSize?: string;
  closetStats?: ProfileClosetStats;
}

const TOP_SIZE_PRESETS = ["XS", "S", "M", "L", "XL"] as const;
const BOTTOM_SIZE_PRESETS = ["26", "28", "30", "S", "M", "L"] as const;
const SHOE_SIZE_PRESETS = [
  "US 6",
  "US 7",
  "US 8",
  "US 9",
  "US 10",
  "US 11",
] as const;

export default function ProfileClient({
  initialFullName,
  email,
  updatedAt,
  initialTopSize = "",
  initialBottomSize = "",
  initialShoeSize = "",
  closetStats,
}: ProfileClientProps) {
  const {
    isStandalone,
    canPromptInstall,
    isIosSafari,
    isInAppBrowser,
    isPrompting,
    promptInstall,
  } = usePwaInstall();

  const [installSheetMode, setInstallSheetMode] = useState<
    "ios" | "in-app" | null
  >(null);
  const [installFeedback, setInstallFeedback] = useState<string | null>(null);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  // Sizing Profile State
  const [topSize, setTopSize] = useState(initialTopSize);
  const [bottomSize, setBottomSize] = useState(initialBottomSize);
  const [shoeSize, setShoeSize] = useState(initialShoeSize);
  const [isSavingSizes, setIsSavingSizes] = useState(false);
  const [sizeFeedback, setSizeFeedback] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  const handleSaveSizes = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingSizes(true);
    setSizeFeedback(null);
    try {
      const res = await updateUserSizes(topSize, bottomSize, shoeSize);
      if (res.success) {
        setSizeFeedback({
          tone: "success",
          text: "Standard sizes saved! Used for 'My Size Only' discovery ✨",
        });
        setTimeout(() => setSizeFeedback(null), 4000);
      } else {
        setSizeFeedback({
          tone: "error",
          text: res.error || "Failed to update sizing profile.",
        });
      }
    } catch {
      setSizeFeedback({
        tone: "error",
        text: "Unexpected error saving sizes.",
      });
    } finally {
      setIsSavingSizes(false);
    }
  };

  const [profileState, profileAction] = useActionState(
    updateProfile,
    createInitialFormState<"fullName">()
  );

  const [passwordState, passwordAction] = useActionState(
    updatePassword,
    createInitialFormState<"password" | "confirmPassword">()
  );

  const handleInstallAppClick = async () => {
    setInstallFeedback(null);
    if (canPromptInstall) {
      const outcome = await promptInstall();
      if (outcome === "accepted") {
        setInstallFeedback("ShareDrobe installed to your home screen!");
      } else if (outcome === "dismissed") {
        setInstallFeedback("Install cancelled — you can install anytime here.");
      }
      return;
    }

    if (isInAppBrowser) {
      setInstallSheetMode("in-app");
      return;
    }

    setInstallSheetMode("ios");
  };

  const formatLastUpdated = (dateStr?: string) => {
    if (!dateStr) return "Last updated recently";
    try {
      const date = new Date(dateStr);
      if (Number.isNaN(date.getTime())) return "Last updated recently";
      return `Last updated ${date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })}`;
    } catch {
      return "Last updated recently";
    }
  };

  const stats = closetStats ?? {
    totalItems: 0,
    lentOutItems: 0,
    circlesCount: 0,
    outfitsCount: 0,
  };

  const snapshotTiles = [
    {
      label: "Pieces",
      count: stats.totalItems,
      href: "/",
      icon: Shirt,
      badgeClass: "bg-surface-subtle text-ink",
    },
    {
      label: "Circles",
      count: stats.circlesCount,
      href: "/sharedrobe",
      icon: Users,
      badgeClass: "bg-sd-accent-soft text-sd-accent-fg",
    },
    {
      label: "Lookbooks",
      count: stats.outfitsCount,
      href: "/outfits/builder",
      icon: Layers,
      badgeClass: "bg-sd-success-soft text-sd-success",
    },
    {
      label: "Lent Out",
      count: stats.lentOutItems,
      href: "/",
      icon: ArrowUpRight,
      badgeClass:
        stats.lentOutItems > 0
          ? "bg-coral-soft text-coral"
          : "bg-surface-subtle text-ink-muted",
    },
  ];

  const sizeFieldConfigs = [
    {
      id: "top-size",
      label: "Top / Shirt Size",
      hint: "e.g., S, M, L, US 6",
      placeholder: "e.g., M or US 6",
      icon: Shirt,
      value: topSize,
      setValue: setTopSize,
      presets: TOP_SIZE_PRESETS,
    },
    {
      id: "bottom-size",
      label: "Bottom / Waist Size",
      hint: "e.g., 28, 30, M, US 4",
      placeholder: "e.g., 28 or M",
      icon: Sparkles,
      value: bottomSize,
      setValue: setBottomSize,
      presets: BOTTOM_SIZE_PRESETS,
    },
    {
      id: "shoe-size",
      label: "Footwear Size",
      hint: "e.g., US 8, 39, 8.5",
      placeholder: "e.g., US 8 or 39",
      icon: Footprints,
      value: shoeSize,
      setValue: setShoeSize,
      presets: SHOE_SIZE_PRESETS,
    },
  ];

  const displayInitials =
    (initialFullName || email || "SD")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "SD";

  return (
    <div className="flex min-h-dvh flex-col items-center bg-sd-subtle sm:py-6">
      {/* Responsive App Shell */}
      <main className="relative flex w-full max-w-md flex-1 flex-col justify-between bg-sd-canvas sm:rounded-[36px] sm:border sm:border-sd-border sm:shadow-[0_24px_80px_-20px_rgb(var(--sd-shadow-rgb)/0.18)]">
        <div className="flex-1 px-4 pt-4 pb-8 sm:px-5 sm:pt-5">
          {/* App Header */}
          <ScreenHeader
            meta="My Profile"
            title="Profile"
            action={
              <div
                className="flex h-11 w-11 items-center justify-center rounded-2xl border border-hairline bg-surface text-sage shadow-card"
                title="Verified Account"
              >
                <ShieldCheck className="h-5 w-5" />
              </div>
            }
          />

          {/* Identity Hero Card */}
          <section className="mt-4 flex items-center gap-3.5 rounded-[22px] border border-sd-border bg-sd-primary p-4 text-sd-primary-fg shadow-editorial">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sd-accent-fg font-display text-lg font-bold text-white shadow-sm">
              {displayInitials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-lg font-bold tracking-tight text-sd-primary-fg">
                {initialFullName || "ShareDrobe Member"}
              </p>
              <p className="truncate text-xs font-medium text-sd-primary-fg/75">{email}</p>
            </div>
            <span className="shrink-0 rounded-full bg-sd-success-soft px-2.5 py-1 font-mono text-[10px] font-bold text-sd-success">
              Verified
            </span>
          </section>

          {/* Compact 4-tile Closet Snapshot */}
          <section
            aria-label="Closet Snapshot"
            className="mt-3 grid grid-cols-4 gap-2"
          >
            {snapshotTiles.map((tile) => {
              const TileIcon = tile.icon;
              return (
                <Link
                  key={tile.label}
                  href={tile.href}
                  prefetch={true}
                  className="group flex min-h-[74px] flex-col items-center justify-center rounded-[18px] border border-hairline bg-surface px-1.5 py-2.5 text-center shadow-card transition hover:border-hairline-strong hover:bg-surface-subtle/50 active:scale-[0.97]"
                >
                  <span
                    className={cn(
                      "flex h-6 w-6 items-center justify-center rounded-lg",
                      tile.badgeClass
                    )}
                  >
                    <TileIcon className="h-3.5 w-3.5" aria-hidden />
                  </span>
                  <span className="mt-1 font-display text-base font-bold leading-none text-ink">
                    {tile.count}
                  </span>
                  <span className="mt-1 truncate font-mono text-[9px] font-bold uppercase tracking-wider text-ink-muted group-hover:text-ink">
                    {tile.label}
                  </span>
                </Link>
              );
            })}
          </section>

          <div className="mt-4 space-y-4">
            {profileState.message && (
              <FormMessage
                tone={profileState.status === "error" ? "error" : "success"}
              >
                {profileState.message}
              </FormMessage>
            )}

            {/* Account Credentials Form */}
            <form action={profileAction} className="space-y-3.5">
              <FieldCard
                label="Display Name"
                htmlFor="profile-name"
                meta="Required"
                helper="Displayed to circle friends in shared wardrobes."
                error={profileState.fieldErrors.fullName}
              >
                <IconInput
                  id="profile-name"
                  name="fullName"
                  type="text"
                  required
                  defaultValue={profileState.values.fullName ?? initialFullName}
                  placeholder="Sophia Chen"
                  icon={User}
                  invalid={Boolean(profileState.fieldErrors.fullName)}
                />
              </FieldCard>

              <FieldCard
                label="Email Address"
                htmlFor="profile-email"
                meta="Verified"
                helper="Used for authentication and share requests."
              >
                <IconInput
                  id="profile-email"
                  name="email"
                  type="email"
                  value={email}
                  readOnly
                  icon={Mail}
                />
              </FieldCard>

              <SubmitButton
                pendingLabel="Updating Credentials..."
                icon={Save}
              >
                Update Credentials
              </SubmitButton>
            </form>

            {/* App Theme & Outlook Switcher */}
            <ThemeSwitcher variant="cards" />

            {/* Sizing & Fit Preferences Card */}
            <section className="rounded-[22px] border border-hairline bg-surface p-4 shadow-card">
              <div className="flex items-center justify-between border-b border-hairline pb-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-accent-soft text-accent">
                    <Ruler className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-ink">
                      Sizing & Fit Profile
                    </h3>
                    <p className="text-[11px] text-ink-muted">
                      Powers &quot;My Size Only&quot; discovery filters
                    </p>
                  </div>
                </div>
                <span className="rounded-lg bg-sd-accent-soft px-2 py-1 font-mono text-[10px] font-bold text-sd-accent-fg">
                  Smart Fit
                </span>
              </div>

              {sizeFeedback && (
                <div className="mt-3">
                  <FormMessage tone={sizeFeedback.tone}>
                    {sizeFeedback.text}
                  </FormMessage>
                </div>
              )}

              <form onSubmit={handleSaveSizes} className="mt-3.5 space-y-3">
                {sizeFieldConfigs.map((field) => (
                  <div key={field.id}>
                    <label
                      htmlFor={field.id}
                      className="mb-1.5 flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wider text-ink"
                    >
                      <span>{field.label}</span>
                      <span className="font-mono text-[10px] font-medium text-ink-muted">
                        {field.hint}
                      </span>
                    </label>
                    <IconInput
                      id={field.id}
                      type="text"
                      value={field.value}
                      onChange={(e) => field.setValue(e.target.value)}
                      placeholder={field.placeholder}
                      icon={field.icon}
                      disabled={isSavingSizes}
                    />
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {field.presets.map((preset) => {
                        const isActive =
                          field.value.trim().toLowerCase() ===
                          preset.toLowerCase();
                        return (
                          <button
                            key={preset}
                            type="button"
                            disabled={isSavingSizes}
                            aria-pressed={isActive}
                            onClick={() =>
                              field.setValue(isActive ? "" : preset)
                            }
                            className={cn(
                              "min-h-[32px] rounded-lg border px-2.5 py-1 font-mono text-[11px] font-bold transition active:scale-95 disabled:opacity-50",
                              isActive
                                ? "border-sd-primary bg-sd-primary text-sd-primary-fg shadow-2xs"
                                : "border-sd-border bg-sd-subtle text-sd-ink-muted hover:border-sd-border-strong hover:text-sd-ink"
                            )}
                          >
                            {preset}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}

                <div className="pt-1">
                  <button
                    type="submit"
                    disabled={isSavingSizes}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl bg-sd-primary px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-sd-primary-fg shadow-card transition hover:bg-sd-primary-hover active:scale-[0.985] disabled:opacity-60"
                  >
                    {isSavingSizes ? (
                      <>
                        <Loader2 size={14} className="animate-spin" />
                        <span>Saving Sizes...</span>
                      </>
                    ) : (
                      <>
                        <Save size={14} />
                        <span>Save Sizing Preferences</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </section>

            {/* ShareDrobe Mobile App Install Card */}
            <section
              aria-label="ShareDrobe Mobile App"
              className="rounded-[22px] border border-hairline bg-surface p-4 shadow-card"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span
                    className={cn(
                      "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                      isStandalone
                        ? "bg-sage-soft text-sage"
                        : "bg-accent-soft text-accent"
                    )}
                  >
                    {isStandalone ? (
                      <CheckCircle2 className="h-5 w-5" />
                    ) : (
                      <Smartphone className="h-5 w-5" />
                    )}
                  </span>
                  <div>
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-ink">
                      ShareDrobe Mobile App
                    </h3>
                    <p className="mt-0.5 text-[11px] text-ink-muted">
                      {isStandalone
                        ? "Running natively in Standalone Mode"
                        : canPromptInstall
                        ? "1-tap Home Screen install ready"
                        : isInAppBrowser
                        ? "Open in Safari or Chrome to install"
                        : isIosSafari
                        ? "Add to iPhone or iPad Home Screen"
                        : "Install on Android or iOS for instant access"}
                    </p>
                  </div>
                </div>

                {isStandalone ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-sage/25 bg-sage-soft px-2.5 py-1 font-mono text-[10px] font-bold text-sage">
                    <CheckCircle2 className="h-3 w-3" />
                    <span>Installed on Device</span>
                  </span>
                ) : (
                  <span className="shrink-0 rounded-full bg-surface-subtle px-2.5 py-1 font-mono text-[10px] font-bold text-ink-secondary">
                    PWA
                  </span>
                )}
              </div>

              {installFeedback && (
                <p className="mt-3 rounded-xl bg-accent-soft px-3 py-2 text-[11px] font-semibold text-ink">
                  {installFeedback}
                </p>
              )}

              {!isStandalone &&
                (canPromptInstall || isIosSafari || isInAppBrowser) && (
                  <div className="mt-3.5">
                    <button
                      type="button"
                      disabled={isPrompting}
                      onClick={handleInstallAppClick}
                      className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl bg-sd-primary px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-sd-primary-fg shadow-editorial transition hover:bg-sd-primary-hover active:scale-[0.985] disabled:opacity-60"
                    >
                      {isPrompting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Opening Installer...</span>
                        </>
                      ) : canPromptInstall ? (
                        <>
                          <Download className="h-4 w-4 text-accent" />
                          <span>Install ShareDrobe App</span>
                        </>
                      ) : (
                        <>
                          <Share className="h-4 w-4 text-accent" />
                          <span>Add to Home Screen</span>
                        </>
                      )}
                    </button>
                  </div>
                )}

              {!isStandalone &&
                !canPromptInstall &&
                !isIosSafari &&
                !isInAppBrowser && (
                  <p className="mt-3 rounded-xl border border-hairline bg-surface-subtle px-3 py-2 text-[11px] leading-relaxed text-ink-muted">
                    Chrome ⋮ → Install app · Safari Share → Add to Home Screen
                  </p>
                )}
            </section>

            {/* Password & Security Card */}
            <section className="rounded-[22px] border border-hairline bg-surface p-4 shadow-card">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface-subtle text-ink">
                    <Lock className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-ink">
                      Password &amp; Security
                    </h3>
                    <p className="truncate text-[11px] text-ink-muted">
                      {formatLastUpdated(updatedAt)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsChangingPassword(!isChangingPassword)}
                  className="flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl bg-surface-subtle px-3 py-1.5 text-xs font-bold text-ink transition hover:bg-accent-soft hover:text-accent active:scale-95"
                >
                  <KeyRound className="h-3.5 w-3.5 text-accent" />
                  <span>{isChangingPassword ? "Cancel" : "Change Password"}</span>
                </button>
              </div>

              {isChangingPassword && (
                <form
                  action={passwordAction}
                  className="mt-3.5 space-y-3 border-t border-hairline pt-3.5"
                >
                  {passwordState.message && (
                    <FormMessage
                      tone={passwordState.status === "error" ? "error" : "success"}
                    >
                      {passwordState.message}
                    </FormMessage>
                  )}

                  <div>
                    <label
                      htmlFor="new-password"
                      className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-ink"
                    >
                      New Password
                    </label>
                    <IconInput
                      id="new-password"
                      name="password"
                      type="password"
                      required
                      placeholder="At least 8 characters"
                      icon={Lock}
                      invalid={Boolean(passwordState.fieldErrors.password)}
                    />
                    {passwordState.fieldErrors.password && (
                      <p className="mt-1 text-[11px] font-semibold text-coral">
                        {passwordState.fieldErrors.password}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="confirm-password"
                      className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-ink"
                    >
                      Confirm Password
                    </label>
                    <IconInput
                      id="confirm-password"
                      name="confirmPassword"
                      type="password"
                      required
                      placeholder="Re-enter new password"
                      icon={Check}
                      invalid={Boolean(passwordState.fieldErrors.confirmPassword)}
                    />
                    {passwordState.fieldErrors.confirmPassword && (
                      <p className="mt-1 text-[11px] font-semibold text-coral">
                        {passwordState.fieldErrors.confirmPassword}
                      </p>
                    )}
                  </div>

                  <div className="flex gap-2 pt-1">
                    <SubmitButton
                      pendingLabel="Updating..."
                      icon={Save}
                      className="flex-1"
                    >
                      Save Password
                    </SubmitButton>
                    <button
                      type="button"
                      onClick={() => setIsChangingPassword(false)}
                      aria-label="Cancel password change"
                      className="flex min-h-[48px] w-12 items-center justify-center rounded-2xl border border-hairline bg-surface-subtle text-ink-muted transition hover:text-ink"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </form>
              )}
            </section>

            {/* Sign Out Action */}
            <div className="pt-1">
              <form action={signOut}>
                <button
                  type="submit"
                  className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl border border-hairline bg-surface py-2.5 text-xs font-bold uppercase tracking-wider text-ink-muted shadow-2xs transition hover:border-coral/40 hover:bg-coral-soft hover:text-coral active:scale-[0.985]"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* Persistent Bottom Nav */}
        <BottomNav />
      </main>

      {installSheetMode && (
        <InstallPwaSheet
          isOpen={true}
          mode={installSheetMode}
          onClose={() => setInstallSheetMode(null)}
        />
      )}
    </div>
  );
}
