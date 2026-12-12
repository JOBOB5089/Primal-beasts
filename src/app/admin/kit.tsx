// Server-safe presentational helpers for the admin panel.
export const input = "w-full rounded-md border border-line bg-bg px-3 py-2 text-sm text-text placeholder:text-muted/60 focus:border-fire focus:outline-none";
export const label = "mb-1 block text-xs font-medium uppercase tracking-wide text-muted";

export function PageHeader({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-display text-4xl tracking-wide">{title}</h1>
        {sub && <p className="mt-1 max-w-2xl text-sm text-muted">{sub}</p>}
      </div>
      {children}
    </div>
  );
}

export function Panel({ title, children, className = "", actions }: { title?: string; children: React.ReactNode; className?: string; actions?: React.ReactNode }) {
  return (
    <section className={`rounded-xl border border-line bg-surface p-4 sm:p-5 ${className}`}>
      {(title || actions) && (
        <div className="mb-3 flex items-center justify-between gap-2">
          {title && <h2 className="text-sm font-semibold uppercase tracking-wider text-muted">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stat({ label: l, value, hint, tone = "text" }: { label: string; value: React.ReactNode; hint?: string; tone?: "text" | "fire" | "primal" }) {
  const c = { text: "text-text", fire: "text-fire", primal: "text-primal-2" }[tone];
  return (
    <div className="rounded-xl border border-line bg-surface p-4">
      <div className="text-xs uppercase tracking-wider text-muted">{l}</div>
      <div className={`mt-1 font-display text-4xl ${c}`}>{value}</div>
      {hint && <div className="mt-1 text-xs text-muted">{hint}</div>}
    </div>
  );
}

const BADGE: Record<string, string> = {
  built_verified: "bg-primal/15 text-primal-2 border-primal/40",
  built_untested: "bg-gold/10 text-gold border-gold/40",
  in_development: "bg-sky-500/10 text-sky-300 border-sky-500/40",
  planned: "bg-violet-500/10 text-violet-300 border-violet-500/40",
  not_available: "bg-white/5 text-muted border-line",
  verified: "bg-primal/15 text-primal-2 border-primal/40",
  needs_founder_input: "bg-fire/10 text-fire-2 border-fire/40",
  open: "bg-fire/10 text-fire-2 border-fire/40",
  pending: "bg-gold/10 text-gold border-gold/40",
  approved: "bg-primal/15 text-primal-2 border-primal/40",
  flagged: "bg-red-500/10 text-red-300 border-red-500/40",
  rejected: "bg-white/5 text-muted border-line",
  active: "bg-primal/15 text-primal-2 border-primal/40",
  completed: "bg-primal/15 text-primal-2 border-primal/40",
  cancelled: "bg-white/5 text-muted border-line",
  revoked: "bg-white/5 text-muted border-line",
  simulated: "bg-violet-500/15 text-violet-200 border-violet-500/50",
};

export function Badge({ children, kind }: { children: React.ReactNode; kind?: string }) {
  return <span className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] font-medium ${BADGE[kind ?? ""] ?? "border-line text-muted"}`}>{children}</span>;
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-lg border border-dashed border-line px-4 py-6 text-center text-sm text-muted">{children}</p>;
}

export const inr = (n: number) => `₹${Number(n).toLocaleString("en-IN")}`;
export const when = (d: string | Date | null | undefined) =>
  d ? new Date(d).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "—";

export const CHANNEL_LABEL: Record<string, string> = { whatsapp: "WhatsApp", school: "School", friends: "Friends", word_of_mouth: "Word of mouth", website: "Website", other: "Other" };
