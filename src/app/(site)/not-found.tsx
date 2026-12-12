import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-32 text-center">
      <p className="font-display text-8xl text-fire">404</p>
      <h1 className="font-display mt-2 text-4xl">This beast escaped</h1>
      <p className="mt-2 text-muted">The page you're looking for doesn't exist.</p>
      <div className="mt-8 flex justify-center gap-3">
        <Link href="/cards" className="rounded-full bg-fire px-5 py-2.5 font-semibold text-black">Browse cards</Link>
        <Link href="/" className="rounded-full border border-white/20 px-5 py-2.5 font-semibold">Home</Link>
      </div>
    </div>
  );
}
