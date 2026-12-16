"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login, register, resendCode, verifyCode, type FormState } from "@/app/actions/auth";
import { FormAlert, SubmitButton } from "./submit-button";

const initial: FormState = {};

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState(login, initial);
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <FormAlert error={state.error} />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="email" className="label">
          Email
        </label>
        <input id="email" name="email" type="email" autoComplete="email" required className="field" />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="password" className="label">
          Password
        </label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="field" />
      </div>
      <SubmitButton pendingText="Logging in...">Log in</SubmitButton>
      <p className="text-center text-sm text-muted-foreground">
        {"New to Lodgira? "}
        <Link href="/register" className="font-semibold text-primary underline">
          Create an account
        </Link>
      </p>
    </form>
  );
}

export function RegisterForm() {
  const [state, action] = useActionState(register, initial);
  return (
    <form action={action} className="flex flex-col gap-4">
      <FormAlert error={state.error} />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="name" className="label">
          Full name
        </label>
        <input id="name" name="name" autoComplete="name" required minLength={2} className="field" />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="email" className="label">
          Email
        </label>
        <input id="email" name="email" type="email" autoComplete="email" required className="field" />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="phone" className="label">
          Phone
        </label>
        <input id="phone" name="phone" type="tel" autoComplete="tel" placeholder="+254712345678" required className="field" />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="password" className="label">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          aria-describedby="password-hint"
          className="field"
        />
        <p id="password-hint" className="text-xs text-muted-foreground">
          At least 8 characters.
        </p>
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className="label mb-1.5">Send my verification code by</legend>
        <div className="flex gap-4 text-sm">
          <label className="flex items-center gap-2">
            <input type="radio" name="channel" value="email" defaultChecked className="accent-primary" />
            Email
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" name="channel" value="phone" className="accent-primary" />
            SMS
          </label>
        </div>
      </fieldset>
      <SubmitButton pendingText="Creating account...">Create account</SubmitButton>
      <p className="text-center text-sm text-muted-foreground">
        {"Already have an account? "}
        <Link href="/login" className="font-semibold text-primary underline">
          Log in
        </Link>
      </p>
    </form>
  );
}

export function VerifyForm() {
  const [state, action] = useActionState(verifyCode, initial);
  const [resendState, resendAction] = useActionState(resendCode, initial);
  return (
    <div className="flex flex-col gap-6">
      <form action={action} className="flex flex-col gap-4">
        <FormAlert error={state.error} />
        <div className="flex flex-col gap-1.5">
          <label htmlFor="code" className="label">
            6-digit code
          </label>
          <input
            id="code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            required
            className="field text-center font-heading text-2xl tracking-[0.5em]"
          />
        </div>
        <SubmitButton pendingText="Verifying...">Verify account</SubmitButton>
      </form>
      <div className="flex flex-col gap-3 border-t border-border pt-4">
        <FormAlert error={resendState.error} message={resendState.message} />
        <p className="text-sm text-muted-foreground">{"Didn't get it? Send a new code by:"}</p>
        <div className="grid grid-cols-2 gap-2">
          <form action={resendAction}>
            <input type="hidden" name="channel" value="email" />
            <SubmitButton className="btn-outline w-full" pendingText="Sending...">
              Email
            </SubmitButton>
          </form>
          <form action={resendAction}>
            <input type="hidden" name="channel" value="phone" />
            <SubmitButton className="btn-outline w-full" pendingText="Sending...">
              SMS
            </SubmitButton>
          </form>
        </div>
      </div>
    </div>
  );
}
