import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy", description: "How Primal Beasts handles information.", alternates: { canonical: "/privacy" } };

export default function Privacy() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="font-display text-6xl">Privacy</h1>
      <div className="mt-6 space-y-4 text-white/80">
        <p>Many of our players are under 18, so we collect as little as possible.</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>The website has no customer accounts, no advertising trackers and no analytics cookies.</li>
          <li>When you tap an Order button we add 1 to an anonymous daily counter. Nothing about you is stored.</li>
          <li>Messages you send to the Beast Guide chat are stored so the founder can answer questions the guide couldn't. Please don't include personal details in the chat.</li>
          <li>Orders happen on WhatsApp. The founder only records what's needed to fulfil your order (a first name and, if needed, a contact number).</li>
          <li>To have your information removed, message us on WhatsApp.</li>
        </ul>
      </div>
    </div>
  );
}
