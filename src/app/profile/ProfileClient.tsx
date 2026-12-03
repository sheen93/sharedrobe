"use client";

import { useActionState, useState } from "react";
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
} from "lucide-react";
import ScreenHeader from "@/components/ui/ScreenHeader";
import FieldCard from "@/components/ui/FieldCard";
import IconInput from "@/components/ui/IconInput";
import SubmitButton from "@/components/ui/SubmitButton";
import FormMessage from "@/components/ui/FormMessage";
import BottomNav from "@/components/BottomNav";
import InstallPwaPrompt from "@/components/InstallPwaPrompt";
import { updateProfile, updatePassword, signOut, updateUserSizes } from "./actions";
import { createInitialFormState } from "@/utils/auth/form-state";

interface ProfileClientProps {
  initialFullName: string;
  email: string;
  updatedAt?: string;
  initialTopSize?: string;
  initialBottomSize?: string;
  initialShoeSize?: string;
}

export default function ProfileClient({
  initialFullName,
  email,
  updatedAt,
  initialTopSize = "",
  initialBottomSize = "",
  initialShoeSize = "",
}: ProfileClientProps) {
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

  const formatLastUpdated = (dateStr?: string) => {
    if (!dateStr) return "Updated recently";
    try {
      const date = new Date(dateStr);
      return `Updated ${date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })}`;
    } catch {
      return "Updated recently";
    }
  };

  const displayInitials =
    (initialFullName || email || "SD")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "SD";

  return (
    <div className="flex min-h-dvh flex-col items-center bg-backdrop sm:py-6">
      {/* Responsive App Shell */}
      <main className="relative flex w-full max-w-md flex-1 flex-col justify-between bg-canvas sm:rounded-[36px] sm:border sm:border-hairline sm:shadow-[0_24px_80px_-20px_rgba(23,20,26,0.18)]">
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
          <section className="mt-4 flex items-center gap-3.5 rounded-[22px] border border-hairline bg-ink p-4 text-white shadow-editorial">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-accent font-display text-lg font-bold text-white shadow-sm">
              {displayInitials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-lg font-bold tracking-tight text-white">
                {initialFullName || "ShareDrobe Member"}
              </p>
              <p className="truncate text-xs font-medium text-white/75">{email}</p>
            </div>
            <span className="shrink-0 rounded-full bg-sage/20 px-2.5 py-1 font-mono text-[10px] font-bold text-emerald-300">
              Verified
            </span>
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
                <span className="rounded-lg bg-surface-subtle px-2 py-1 font-mono text-[10px] font-bold text-accent">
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
                {/* Top Size */}
                <div>
                  <label
                    htmlFor="top-size"
                    className="mb-1.5 flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wider text-ink"
                  >
                    <span>Top / Shirt Size</span>
                    <span className="font-mono text-[10px] font-medium text-ink-muted">
                      e.g., S, M, L, US 6
                    </span>
                  </label>
                  <IconInput
                    id="top-size"
                    type="text"
                    value={topSize}
                    onChange={(e) => setTopSize(e.target.value)}
                    placeholder="e.g., M or US 6"
                    icon={Shirt}
                    disabled={isSavingSizes}
                  />
                </div>

                {/* Bottom Size */}
                <div>
                  <label
                    htmlFor="bottom-size"
                    className="mb-1.5 flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wider text-ink"
                  >
                    <span>Bottom / Waist Size</span>
                    <span className="font-mono text-[10px] font-medium text-ink-muted">
                      e.g., 28, 30, M, US 4
                    </span>
                  </label>
                  <IconInput
                    id="bottom-size"
                    type="text"
                    value={bottomSize}
                    onChange={(e) => setBottomSize(e.target.value)}
                    placeholder="e.g., 28 or M"
                    icon={Sparkles}
                    disabled={isSavingSizes}
                  />
                </div>

                {/* Shoe Size */}
                <div>
                  <label
                    htmlFor="shoe-size"
                    className="mb-1.5 flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wider text-ink"
                  >
                    <span>Footwear Size</span>
                    <span className="font-mono text-[10px] font-medium text-ink-muted">
                      e.g., US 8, 39, 8.5
                    </span>
                  </label>
                  <IconInput
                    id="shoe-size"
                    type="text"
                    value={shoeSize}
                    onChange={(e) => setShoeSize(e.target.value)}
                    placeholder="e.g., US 8 or 39"
                    icon={Footprints}
                    disabled={isSavingSizes}
                  />
                </div>

                <div className="pt-1">
                  <button
                    type="submit"
                    disabled={isSavingSizes}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl bg-ink px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-card transition hover:bg-ink-hover active:scale-[0.985] disabled:opacity-60"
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

            {/* Download / Install ShareDrobe Mobile App */}
            <InstallPwaPrompt variant="profile-card" />

            {/* Password Card */}
            <section className="rounded-[22px] border border-hairline bg-surface p-4 shadow-card">
              <div className="mb-2 flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wider text-ink">
                <span>Password</span>
                <span className="font-mono text-[10px] font-semibold text-accent">
                  Secured
                </span>
              </div>
              <div className="relative">
                <input
                  type="password"
                  value="••••••••••••"
                  readOnly
                  aria-label="Current password mask"
                  className="min-h-[44px] w-full rounded-xl border border-hairline-strong bg-surface-subtle py-2.5 pr-10 pl-3.5 font-mono text-sm tracking-widest text-ink focus:outline-none"
                />
                <div className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-ink-muted">
                  <Lock className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2.5 flex items-center justify-between gap-2">
                <p className="text-[11px] text-ink-muted">
                  {formatLastUpdated(updatedAt)}
                </p>
                <button
                  type="button"
                  onClick={() => setIsChangingPassword(!isChangingPassword)}
                  className="flex min-h-[36px] items-center gap-1.5 rounded-xl bg-surface-subtle px-3 py-1.5 text-xs font-bold text-ink transition hover:bg-accent-soft hover:text-accent"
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
    </div>
  );
}
