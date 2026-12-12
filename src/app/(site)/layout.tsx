import { Nav } from "@/components/nav";
import { Footer } from "@/components/footer";
import { ChatWidget } from "@/components/chat-widget";
import { QuickActions } from "@/components/quick-actions";
import { getSettings } from "@/lib/repo";

// Price shown in the sticky order bar comes from settings, so refresh it like the other pages.
export const revalidate = 60;

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-fire focus:px-4 focus:py-2 focus:text-black">
        Skip to content
      </a>
      <Nav />
      <main id="main">{children}</main>
      <Footer />
      <QuickActions price={settings.official_price} />
      <ChatWidget />
    </>
  );
}
