"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-32 text-center">
      <h1 className="font-display text-5xl">Something went wrong</h1>
      <p className="mt-2 text-muted">Please try again. If it keeps happening, message us on WhatsApp.</p>
      <button onClick={reset} className="mt-8 rounded-full bg-fire px-5 py-2.5 font-semibold text-black">Try again</button>
    </div>
  );
}
