import Image from "next/image";
import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-line bg-[#070709]">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="relative h-16 w-36">
            <Image src="/images/brand/logo.png" alt="Primal Beasts" fill sizes="144px" className="object-contain object-left" />
          </div>
          <p className="mt-4 max-w-sm text-sm text-muted">A physical trading card game for 2 players, ages 10–18. Unleash your beast.</p>
        </div>
        <div>
          <h2 className="font-display text-xl text-white">Explore</h2>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            <li><Link className="hover:text-white" href="/cards">Card catalog</Link></li>
            <li><Link className="hover:text-white" href="/discover">Discover the creatures</Link></li>
            <li><Link className="hover:text-white" href="/items">Items</Link></li>
            <li><Link className="hover:text-white" href="/how-to-play">How to play</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="font-display text-xl text-white">Buy</h2>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            <li><Link className="hover:text-white" href="/order">Order on WhatsApp</Link></li>
            <li><Link className="hover:text-white" href="/singles">Buy single cards</Link></li>
            <li><Link className="hover:text-white" href="/#faq">FAQ</Link></li>
            <li><Link className="hover:text-white" href="/privacy">Privacy</Link></li>
          </ul>
        </div>
      </div>
      <p className="border-t border-line px-4 py-5 text-center text-xs text-muted">© {new Date().getFullYear()} Primal Beasts.</p>
    </footer>
  );
}
