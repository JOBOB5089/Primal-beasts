import { Nav } from "@/components/nav";
import { Footer } from "@/components/footer";
import { ChatWidget } from "@/components/chat-widget";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-fire focus:px-4 focus:py-2 focus:text-black">
        Skip to content
      </a>
      <Nav />
      <main id="main">{children}</main>
      <Footer />
      <ChatWidget />
    </>
  );
}
