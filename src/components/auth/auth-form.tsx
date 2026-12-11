"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { forgotPasswordSchema, loginSchema, resetPasswordSchema, signupSchema } from "@/modules/auth/auth.schemas";
import { accountButton, accountFocus, accountLink } from "./account-shell";
import { inviteAuthPath, invitePath } from "@/modules/members/members.schemas";

const forms = {
  signup: {
    title: "Create your account",
    intro: "Start with an account for your wedding plans.",
    action: "Sign up",
    schema: signupSchema,
  },
  login: {
    title: "Welcome back",
    intro: "Log in to Make My Marriage.",
    action: "Log in",
    schema: loginSchema,
  },
  "forgot-password": {
    title: "Forgot your password?",
    intro: "Enter your account email and we’ll send you a reset link if an account exists.",
    action: "Send reset link",
    schema: forgotPasswordSchema,
  },
  "reset-password": {
    title: "Choose a new password",
    intro: "You’ll log in again using your new password.",
    action: "Reset password",
    schema: resetPasswordSchema,
  },
};

const inputStyle = "mt-1.5 min-h-11 w-full min-w-0 rounded-xl border border-control-border bg-bg-surface px-3 py-2 text-base text-text-primary focus:border-primary focus:outline-2 focus:outline-offset-0 focus:outline-primary aria-invalid:border-error";
const titleStyle = "font-serif text-3xl leading-tight font-semibold tracking-tight text-primary sm:text-4xl";

export function AuthForm({ mode, token, inviteToken }: { mode: keyof typeof forms; token?: string; inviteToken?: string }) {
  const router = useRouter();
  const form = forms[mode];
  const [isVisible, setIsVisible] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const isSignup = mode === "signup";
  const isLogin = mode === "login";
  const isReset = mode === "reset-password";
  const isForgot = mode === "forgot-password";

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) return;

    const values = Object.fromEntries(new FormData(event.currentTarget));
    const parsed = form.schema.safeParse(values);
    setError("");
    setFields({});

    if (!parsed.success) {
      const details: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (typeof field === "string") details[field] ??= issue.message;
      }
      setFields(details);
      setError(details.token ?? "Check the highlighted fields.");
      return;
    }

    setIsPending(true);
    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      if (!response.ok) {
        const body = await response.json().catch(() => null);
        setError(body?.error?.message ?? "Something went wrong. Please try again.");
        setFields(body?.error?.details ?? {});
        return;
      }

      if (isLogin || isSignup) {
        router.replace(inviteToken ? invitePath(inviteToken) : "/welcome");
        router.refresh();
      } else {
        setIsComplete(true);
      }
    } catch {
      setError("We couldn’t reach the server. Please try again.");
    } finally {
      setIsPending(false);
    }
  }

  if (isComplete || (isReset && !token)) {
    const heading = isForgot ? "Check your inbox" : isComplete ? "Password updated" : "Reset link unavailable";
    const message = isForgot
      ? "If an account exists for that email address, you’ll receive a link to set a new password."
      : isComplete
        ? "You can now log in with your new password."
        : "Request a new link to reset your password.";

    return (
      <div role="status">
        <h1 className={titleStyle}>{heading}</h1>
        <p className="mt-3 text-sm leading-6 text-text-secondary">{message}</p>
        <Link href={isComplete ? "/login" : "/forgot-password"} className={`mt-6 w-full ${accountButton}`}>
          {isComplete ? "Back to log in" : "Request a new link"}
        </Link>
      </div>
    );
  }

  return (
    <>
      <h1 className={titleStyle}>{form.title}</h1>
      <p className="mt-3 text-sm leading-6 text-text-secondary">{form.intro}</p>
      <form className="mt-6 space-y-4" method="post" action={`/api/auth/${mode}`} onSubmit={onSubmit} noValidate aria-busy={isPending}>
        {error && <p role="alert" className="rounded-lg border border-border bg-bg-muted px-3 py-2.5 text-sm text-primary">{error}</p>}
        {isSignup && (
          <div>
            <label className="text-sm font-semibold" htmlFor="name">Full name</label>
            <input id="name" name="name" autoComplete="name" maxLength={100} required className={inputStyle} aria-invalid={Boolean(fields.name)} aria-describedby={fields.name ? "name-error" : undefined} />
            {fields.name && <p id="name-error" className="mt-1 text-xs text-primary">{fields.name}</p>}
          </div>
        )}
        {!isReset && (
          <div>
            <label className="text-sm font-semibold" htmlFor="email">Email address</label>
            <input id="email" name="email" type="email" autoComplete={isLogin ? "username" : "email"} maxLength={254} required className={inputStyle} aria-invalid={Boolean(fields.email)} aria-describedby={fields.email ? "email-error" : undefined} />
            {fields.email && <p id="email-error" className="mt-1 text-xs text-primary">{fields.email}</p>}
          </div>
        )}
        {isReset && <input type="hidden" name="token" value={token} />}
        {!isForgot && (
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-x-2">
              <label className="text-sm font-semibold" htmlFor="password">{isReset ? "New password" : "Password"}</label>
              {isLogin && <Link className={`text-xs ${accountLink}`} href="/forgot-password">Forgot password?</Link>}
            </div>
            <div className="relative">
              <input id="password" name="password" type={isVisible ? "text" : "password"} autoComplete={isLogin ? "current-password" : "new-password"} required className={`${inputStyle} pr-12`} aria-invalid={Boolean(fields.password)} aria-describedby={fields.password ? "password-error" : isLogin ? undefined : "password-hint"} />
              <button type="button" className={`absolute inset-y-1.5 right-0 bottom-0 grid w-11 cursor-pointer place-items-center rounded-r-xl text-primary ${accountFocus}`} aria-label={isVisible ? "Hide password" : "Show password"} onClick={() => setIsVisible(!isVisible)}>
                {isVisible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
              </button>
            </div>
            {fields.password ? <p id="password-error" className="mt-1 text-xs text-primary">{fields.password}</p> : !isLogin && (
              <p id="password-hint" className="mt-1.5 text-xs leading-5 text-text-secondary">Use at least 8 characters and no more than 72 UTF-8 bytes.</p>
            )}
          </div>
        )}
        <button type="submit" className={`w-full cursor-pointer ${accountButton}`} disabled={isPending}>{isPending ? "Please wait…" : form.action}</button>
      </form>
      <p className="mt-5 text-center text-sm leading-6 text-text-secondary">
        {isReset ? <Link href="/forgot-password" className={accountLink}>Request a new reset link</Link> : isLogin ? <>New to Make My Marriage? <Link href={inviteAuthPath("signup", inviteToken)} prefetch={false} className={accountLink}>Sign up</Link></> : (
          <>{isSignup && "Already have an account? "}<Link href={inviteAuthPath("login", inviteToken)} prefetch={false} className={accountLink}>{isSignup ? "Log in" : "Back to log in"}</Link></>
        )}
      </p>
    </>
  );
}
