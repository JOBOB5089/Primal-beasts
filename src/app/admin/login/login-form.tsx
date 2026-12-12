"use client";
import { loginAction } from "../actions";
import { ActionForm, SubmitButton } from "../ui";

export function LoginForm() {
  return (
    <ActionForm action={loginAction} className="mt-6 space-y-3" resetOnSuccess={false}>
      <div>
        <label htmlFor="username" className="mb-1 block text-xs uppercase tracking-wide text-muted">Username</label>
        <input id="username" name="username" autoComplete="username" required className="w-full rounded-md border border-line bg-bg px-3 py-2 text-sm focus:border-fire focus:outline-none" />
      </div>
      <div>
        <label htmlFor="password" className="mb-1 block text-xs uppercase tracking-wide text-muted">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="w-full rounded-md border border-line bg-bg px-3 py-2 text-sm focus:border-fire focus:outline-none" />
      </div>
      <SubmitButton className="w-full py-2">Sign in</SubmitButton>
    </ActionForm>
  );
}
