"use client";

import { useActionState, useState } from "react";
import {
  Mail,
  Lock,
  User,
  LogIn,
  UserPlus,
  Shirt,
  Sparkles,
  QrCode,
} from "lucide-react";
import { signIn, signUp } from "./actions";
import { createInitialFormState } from "@/utils/auth/form-state";
import FieldCard from "@/components/ui/FieldCard";
import IconInput from "@/components/ui/IconInput";
import SubmitButton from "@/components/ui/SubmitButton";
import FormMessage from "@/components/ui/FormMessage";
import ThemeSwitcher from "@/components/ThemeSwitcher";
import { cn } from "@/utils/cn";

interface LoginClientProps {
  nextPath: string;
  initialError?: string | null;
}

export default function LoginClient({ nextPath, initialError }: LoginClientProps) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");

  const [signInState, signInAction] = useActionState(
    signIn,
    createInitialFormState<"email" | "password">()
  );

  const [signUpState, signUpAction] = useActionState(
    signUp,
    createInitialFormState<"fullName" | "email" | "password">()
  );

  const isHandoffRedirect = nextPath.startsWith("/handoff");

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-sd-subtle sm:py-6">
      {/* Responsive App Shell */}
      <main className="relative flex w-full max-w-md flex-1 flex-col justify-center bg-sd-canvas px-5 pt-6 pb-24 sm:flex-initial sm:rounded-[36px] sm:border sm:border-sd-border sm:shadow-[0_24px_80px_-20px_rgb(var(--sd-shadow-rgb)/0.18)]">
        {/* Editorial Hero Card */}
        <section className="relative overflow-hidden rounded-[26px] border border-sd-border bg-sd-primary p-5 text-sd-primary-fg shadow-editorial">
          <div className="pointer-events-none absolute -top-10 -right-10 h-32 w-32 rounded-full bg-sd-accent/35 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-10 -left-8 h-24 w-24 rounded-full bg-sd-accent/25 blur-2xl" />

          <div className="relative flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sd-primary-fg/12 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-sd-primary-fg/90 backdrop-blur-xs">
              <Sparkles className="h-3 w-3 text-sd-accent" />
              Circular Closet Network
            </span>
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sd-primary-fg/12 text-sd-primary-fg">
              <Shirt className="h-5 w-5" />
            </div>
          </div>

          <h1 className="relative mt-4 font-display text-3xl font-bold tracking-tight text-sd-primary-fg">
            ShareDrobe
          </h1>
          <p className="relative mt-1.5 text-xs leading-relaxed text-sd-primary-fg/80">
            Digitize your personal closet, curate fits with friends, and swap pieces with live QR handoffs.
          </p>

          <div className="relative mt-4 flex flex-wrap gap-1.5">
            <span className="rounded-lg bg-sd-primary-fg/10 px-2 py-1 text-[10px] font-semibold text-sd-primary-fg/90">
              Closet Racks
            </span>
            <span className="rounded-lg bg-sd-primary-fg/10 px-2 py-1 text-[10px] font-semibold text-sd-primary-fg/90">
              Lookbook Studio
            </span>
            <span className="rounded-lg bg-sd-primary-fg/10 px-2 py-1 text-[10px] font-semibold text-sd-primary-fg/90">
              24h QR Handoff
            </span>
          </div>
        </section>

        {/* Contextual Banner for Scanned Handoff Links */}
        {isHandoffRedirect && (
          <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-sd-accent/30 bg-sd-accent-soft px-3.5 py-3 text-xs font-semibold text-sd-ink shadow-2xs">
            <QrCode className="mt-0.5 h-4 w-4 shrink-0 text-sd-accent" />
            <span className="leading-relaxed">
              Sign in or create an account to complete your scanned garment handoff verification.
            </span>
          </div>
        )}

        {initialError === "confirmation_failed" && (
          <div className="mt-4">
            <FormMessage tone="error">
              Your email confirmation link expired or was already used. Please sign in or request a new account link.
            </FormMessage>
          </div>
        )}

        {/* Mode Segmented Switcher */}
        <div className="mt-5 grid grid-cols-2 rounded-2xl border border-sd-border bg-sd-subtle p-1">
          <button
            type="button"
            onClick={() => setMode("signin")}
            className={cn(
              "min-h-[44px] rounded-xl text-xs font-bold tracking-tight transition-all",
              mode === "signin"
                ? "bg-sd-primary text-sd-primary-fg shadow-card"
                : "text-sd-ink-muted hover:text-sd-ink"
            )}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode("signup")}
            className={cn(
              "min-h-[44px] rounded-xl text-xs font-bold tracking-tight transition-all",
              mode === "signup"
                ? "bg-sd-primary text-sd-primary-fg shadow-card"
                : "text-sd-ink-muted hover:text-sd-ink"
            )}
          >
            Create Account
          </button>
        </div>

        {/* Auth Forms */}
        <div className="mt-4">
          {mode === "signin" ? (
            <form action={signInAction} className="space-y-3.5">
              <input type="hidden" name="next" value={nextPath} />

              {signInState.message && (
                <FormMessage
                  tone={signInState.status === "error" ? "error" : "success"}
                >
                  {signInState.message}
                </FormMessage>
              )}

              <FieldCard
                label="Email"
                htmlFor="signin-email"
                meta="Account"
                error={signInState.fieldErrors.email}
              >
                <IconInput
                  id="signin-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="sophia.chen@example.com"
                  defaultValue={signInState.values.email ?? ""}
                  icon={Mail}
                  invalid={Boolean(signInState.fieldErrors.email)}
                />
              </FieldCard>

              <FieldCard
                label="Password"
                htmlFor="signin-password"
                meta="Required"
                error={signInState.fieldErrors.password}
              >
                <IconInput
                  id="signin-password"
                  name="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  icon={Lock}
                  invalid={Boolean(signInState.fieldErrors.password)}
                />
              </FieldCard>

              <div className="pt-1">
                <SubmitButton pendingLabel="Signing in..." icon={LogIn}>
                  Sign In to ShareDrobe
                </SubmitButton>
              </div>

              <div className="pt-1 text-center">
                <button
                  type="button"
                  onClick={() => setMode("signup")}
                  className="min-h-[44px] px-2 text-xs font-semibold text-sd-ink-muted transition hover:text-sd-ink"
                >
                  New to ShareDrobe?{" "}
                  <span className="font-bold text-sd-ink underline decoration-sd-accent decoration-2 underline-offset-4">
                    Create an account
                  </span>
                </button>
              </div>
            </form>
          ) : (
            <form action={signUpAction} className="space-y-3.5">
              <input type="hidden" name="next" value={nextPath} />

              {signUpState.message && (
                <FormMessage
                  tone={signUpState.status === "error" ? "error" : "success"}
                >
                  {signUpState.message}
                </FormMessage>
              )}

              <FieldCard
                label="Full Name"
                htmlFor="signup-name"
                meta="Required"
                helper="Displayed to circle friends in shared wardrobes."
                error={signUpState.fieldErrors.fullName}
              >
                <IconInput
                  id="signup-name"
                  name="fullName"
                  type="text"
                  required
                  autoComplete="name"
                  placeholder="Sophia Chen"
                  defaultValue={signUpState.values.fullName ?? ""}
                  icon={User}
                  invalid={Boolean(signUpState.fieldErrors.fullName)}
                />
              </FieldCard>

              <FieldCard
                label="Email"
                htmlFor="signup-email"
                meta="Required"
                helper="Used for authentication and share requests."
                error={signUpState.fieldErrors.email}
              >
                <IconInput
                  id="signup-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="sophia.chen@example.com"
                  defaultValue={signUpState.values.email ?? ""}
                  icon={Mail}
                  invalid={Boolean(signUpState.fieldErrors.email)}
                />
              </FieldCard>

              <FieldCard
                label="Password"
                htmlFor="signup-password"
                meta="Min 8 chars"
                helper="Must be at least 8 characters long."
                error={signUpState.fieldErrors.password}
              >
                <IconInput
                  id="signup-password"
                  name="password"
                  type="password"
                  required
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  icon={Lock}
                  invalid={Boolean(signUpState.fieldErrors.password)}
                />
              </FieldCard>

              <div className="pt-1">
                <SubmitButton pendingLabel="Creating Account..." icon={UserPlus}>
                  Create Account
                </SubmitButton>
              </div>

              <div className="pt-1 text-center">
                <button
                  type="button"
                  onClick={() => setMode("signin")}
                  className="min-h-[44px] px-2 text-xs font-semibold text-sd-ink-muted transition hover:text-sd-ink"
                >
                  Already have an account?{" "}
                  <span className="font-bold text-sd-ink underline decoration-sd-accent decoration-2 underline-offset-4">
                    Sign in
                  </span>
                </button>
              </div>
            </form>
          )}

          <ThemeSwitcher variant="compact" />
        </div>
      </main>
    </div>
  );
}
