import Image from "next/image";
import Link from "next/link";
import { requireFounder } from "@/lib/auth";
import { dbConfigured } from "@/lib/db";
import { llmConfigured } from "@/lib/agents/llm";
import { logoutAction } from "../actions";
import { SideNav } from "./side-nav";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const founder = await requireFounder();
  const db = dbConfigured();
  const ai = llmConfigured();
  return (
    <div className="lg:grid lg:grid-cols-[230px_1fr]">
      <aside className="border-b border-line bg-surface lg:sticky lg:top-0 lg:h-dvh lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between gap-2 p-4">
          <Link href="/admin" className="flex items-center gap-2">
            <Image src="/images/brand/logo.png" alt="Primal Beasts" width={100} height={46} className="h-auto w-24" />
            <span className="text-[10px] uppercase tracking-widest text-muted">Founder</span>
          </Link>
          <form action={logoutAction} className="lg:hidden">
            <button className="text-xs text-muted hover:text-text">Sign out</button>
          </form>
        </div>
        <SideNav />
        <div className="hidden space-y-1 border-t border-line p-4 text-xs text-muted lg:block">
          <p>Signed in as <span className="text-text">{founder.username}</span></p>
          <p>Database: {db ? <span className="text-primal-2">connected</span> : <span className="text-fire-2">not configured</span>}</p>
          <p>AI: {ai ? <span className="text-primal-2">configured</span> : <span className="text-gold">rules mode (no key)</span>}</p>
          <form action={logoutAction} className="pt-2">
            <button className="rounded border border-line px-2 py-1 hover:border-muted hover:text-text">Sign out</button>
          </form>
          <Link href="/" className="block pt-1 hover:text-text">← View website</Link>
        </div>
      </aside>
      <main className="min-w-0 px-4 py-6 sm:px-8">
        {!db && (
          <div className="mb-6 rounded-lg border border-fire/40 bg-fire/10 p-3 text-sm text-fire-2">
            No database is configured (<code>DATABASE_URL</code>). You are seeing verified defaults; nothing can be saved. See README → Supabase setup.
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
