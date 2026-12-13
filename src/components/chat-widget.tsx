"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

type Msg = { role: "customer" | "referee"; content: string };
const KEY = "pb_chat_conversation";
const SUGGESTIONS = ["What's inside a pack?", "Who wins, Pyrorex vs Hydrakeel?", "Best dragon team?", "How do I beat Dimensional King?", "How do I play?", "How do I order?"];

/** Customer chat with the Referee/Concierge agent. All answers come from the server (/api/chat). */
export function ChatWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs, busy]);
  if (pathname.startsWith("/admin")) return null;

  async function send(text: string) {
    const message = text.trim();
    if (!message || busy) return;
    setError(null);
    setInput("");
    setMsgs((m) => [...m, { role: "customer", content: message }]);
    setBusy(true);
    let conversationId: string | null = null;
    try {
      conversationId = localStorage.getItem(KEY);
    } catch {}
    try {
      const res = await fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ message, conversationId }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong");
      try {
        localStorage.setItem(KEY, data.conversationId);
      } catch {}
      setMsgs((m) => [...m, { role: "referee", content: data.reply }]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="pb-chat"
        className="pb-chat-btn fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-full border border-white/15 bg-surface-2 px-4 py-3 text-sm font-semibold text-white shadow-2xl transition hover:border-fire"
      >
        <span className="h-2.5 w-2.5 rounded-full bg-primal" aria-hidden />
        {open ? "Close guide" : (
          <>
            <span className="sm:hidden">Ask</span>
            <span className="hidden sm:inline">Ask the Beast Guide</span>
          </>
        )}
      </button>
      <AnimatePresence>
      {open && (
        <motion.section initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12 }} transition={{ duration: 0.2 }} id="pb-chat" aria-label="Primal Beasts guide chat" className="pb-chat-panel fixed inset-x-3 bottom-20 z-50 flex max-h-[75vh] flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl sm:inset-x-auto sm:right-4 sm:w-[380px]">
          <header className="border-b border-line px-4 py-3">
            <p className="font-display text-xl text-white">Beast Guide</p>
            <p className="text-xs text-muted">Answers come from verified Primal Beasts info. Please don't share personal details here — chats are saved so the founder can follow up on questions.</p>
          </header>
          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
            {msgs.length === 0 && (
              <div className="space-y-2">
                <p className="text-sm text-muted">Ask about cards, rules, strategy, packs, price or ordering. I can work out matchups, counters and legal teams from the card text.</p>
                <div className="flex flex-wrap gap-2">
                  {SUGGESTIONS.map((s) => (
                    <button key={s} type="button" onClick={() => send(s)} className="rounded-full border border-line px-3 py-1.5 text-xs text-white hover:border-fire">
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {msgs.map((m, i) => (
              <div key={i} className={`max-w-[88%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-sm ${m.role === "customer" ? "ml-auto bg-fire text-black" : "bg-surface-2 text-white"}`}>
                {m.content}
              </div>
            ))}
            {busy && (
              <div className="flex w-16 gap-1 rounded-2xl bg-surface-2 px-3.5 py-3" aria-label="Guide is typing">
                {[0, 1, 2].map((i) => (
                  <span key={i} className="h-2 w-2 animate-bounce rounded-full bg-white/50" style={{ animationDelay: `${i * 120}ms` }} />
                ))}
              </div>
            )}
            {error && (
              <p role="alert" className="rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {error}
              </p>
            )}
          </div>
          <form
            className="flex gap-2 border-t border-line p-3"
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
          >
            <label htmlFor="pb-chat-input" className="sr-only">
              Your question
            </label>
            <input id="pb-chat-input" value={input} maxLength={1000} onChange={(e) => setInput(e.target.value)} placeholder="Type your question…" className="flex-1 rounded-full border border-line bg-bg px-4 py-2.5 text-sm text-white placeholder:text-muted focus:border-fire focus:outline-none" />
            <button type="submit" disabled={busy || !input.trim()} className="rounded-full bg-fire px-4 text-sm font-semibold text-black disabled:opacity-40">
              Send
            </button>
          </form>
        </motion.section>
      )}
      </AnimatePresence>
    </>
  );
}
