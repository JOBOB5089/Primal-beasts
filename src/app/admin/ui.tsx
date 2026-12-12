"use client";
import { createContext, startTransition, useActionState, useContext, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import type { ActionState } from "./actions";

type Action = (s: ActionState, fd: FormData) => Promise<ActionState>;

const Pending = createContext(false);

export function SubmitButton({ children, variant = "fire", className = "" }: { children: React.ReactNode; variant?: "fire" | "ghost" | "danger"; className?: string }) {
  const { pending: formPending } = useFormStatus();
  const ctxPending = useContext(Pending);
  const pending = formPending || ctxPending;
  const styles = {
    fire: "bg-fire text-black hover:bg-fire-2",
    ghost: "border border-line text-text hover:border-muted",
    danger: "border border-red-500/60 text-red-300 hover:bg-red-500/10",
  }[variant];
  return (
    <button type="submit" disabled={pending} className={`rounded-md px-3 py-1.5 text-sm font-semibold transition disabled:opacity-50 ${styles} ${className}`}>
      {pending ? "Working…" : children}
    </button>
  );
}

/**
 * A form bound to a server action that returns { ok | error }; shows the result inline.
 * Submits manually so React does not clear the inputs when the server rejects them; resets only on success.
 */
export function ActionForm({ action, children, className = "", pre = false, resetOnSuccess = true }: { action: Action; children: React.ReactNode; className?: string; pre?: boolean; resetOnSuccess?: boolean }) {
  const [state, formAction, isPending] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok && resetOnSuccess) ref.current?.reset();
  }, [state, resetOnSuccess]);
  return (
    <form
      ref={ref}
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => formAction(fd));
      }}
    >
      <Pending.Provider value={isPending}>{children}</Pending.Provider>
      {state?.error && (
        <p role="alert" className="mt-2 rounded border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">
          {state.error}
        </p>
      )}
      {state?.ok && (
        <p role="status" className={`mt-2 rounded border border-primal/40 bg-primal/10 px-3 py-2 text-sm text-primal-2 ${pre ? "whitespace-pre-wrap" : ""}`}>
          {state.ok}
        </p>
      )}
      {state?.data != null && pre && (
        <details className="mt-2 text-xs text-muted">
          <summary className="cursor-pointer">Details</summary>
          <pre className="mt-1 max-h-80 overflow-auto rounded bg-black/40 p-2">{JSON.stringify(state.data, null, 2)}</pre>
        </details>
      )}
    </form>
  );
}

export function ConfirmButton({ children, message, className = "" }: { children: React.ReactNode; message: string; className?: string }) {
  return (
    <button
      type="submit"
      className={`rounded-md border border-red-500/60 px-2 py-1 text-xs text-red-300 hover:bg-red-500/10 ${className}`}
      onClick={(e) => {
        if (!confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
