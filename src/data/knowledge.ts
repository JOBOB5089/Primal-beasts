/**
 * Seed knowledge base: verified business facts, open questions and feature statuses.
 * These are the defaults; once a database is connected the founder edits them in /admin and the DB copy wins.
 * Rule: nothing goes in here as "verified" unless the founder supplied it.
 */
export type FactStatus = "verified" | "needs_founder_input";
export interface ProductFact {
  key: string;
  label: string;
  value: string;
  status: FactStatus;
  /** Shown publicly (e.g. FAQ). Facts needing founder input are never shown as answers. */
  isPublic: boolean;
  question?: string;
  topics: string[];
}

export const DEFAULT_FACTS: ProductFact[] = [
  { key: "brand", label: "Brand", value: "Primal Beasts", status: "verified", isPublic: true, topics: ["brand"] },
  {
    key: "what_is",
    label: "What it is",
    value: "Primal Beasts is a physical trading card game for 2 players, built to be interesting, competitive and fun for friends and family to play together.",
    status: "verified",
    isPublic: true,
    question: "What is Primal Beasts?",
    topics: ["about"],
  },
  { key: "audience", label: "Target age", value: "Designed for ages 10–18.", status: "verified", isPublic: true, question: "What age is it for?", topics: ["age", "audience", "parent"] },
  { key: "players", label: "Players", value: "2 players.", status: "verified", isPublic: true, question: "How many people can play?", topics: ["players"] },
  { key: "duration", label: "Game length", value: "An average game takes 30–45 minutes.", status: "verified", isPublic: true, question: "How long does a game take?", topics: ["duration", "time"] },
  { key: "price", label: "Price", value: "₹599 per pack.", status: "verified", isPublic: true, question: "How much does a pack cost?", topics: ["price"] },
  {
    key: "pack_contents",
    label: "Pack contents",
    value: "One physical pack contains 8–10 cards, with a chance of getting a high-value, powerful card.",
    status: "verified",
    isPublic: true,
    question: "What's inside a pack?",
    topics: ["contents"],
  },
  {
    key: "packaging",
    label: "Packaging",
    value: "Cards come in a white resealable pouch with the Primal Beasts logo on the front and the Quick Start guide and 14 printed rules on the back.",
    status: "verified",
    isPublic: true,
    topics: ["packaging"],
  },
  { key: "ordering", label: "How to order", value: "Orders are taken on WhatsApp. Tap an Order button on the website to open a WhatsApp chat with a prefilled message.", status: "verified", isPublic: true, question: "How do I order?", topics: ["order", "whatsapp"] },
  { key: "launch_date", label: "Launch date", value: "7 December 2026.", status: "verified", isPublic: true, topics: ["launch"] },
  { key: "product_status", label: "Product status", value: "The physical product is ready.", status: "verified", isPublic: false, topics: ["status"] },
  {
    key: "card_set",
    label: "Card set",
    value: "80 numbered creature cards: 37 Dragons, 37 Dinosaurs and 6 Gods. There are also 35 items, ranging from Common up to one Divine Artifact.",
    status: "verified",
    isPublic: true,
    question: "How many cards are there?",
    topics: ["cards", "set"],
  },
  {
    key: "classes",
    label: "Dragons, Dinosaurs and Gods",
    value:
      "There are 37 Dragons, 37 Dinosaurs and 6 Gods. Dragon attacks mostly cost dragon energy and Dinosaur attacks mostly cost dino energy. Many Dinosaur cards name a real species as their subspecies (for example Pyrorex is a Tyrannosaurus Rex). Gods are the 6 most powerful cards (1200–2000 power), and 5 of them have a signature attack that can only be used once per game.",
    status: "verified",
    isPublic: true,
    question: "What's the difference between Dragons, Dinosaurs and Gods?",
    topics: ["class", "dragon", "dinosaur", "god"],
  },
  // ---------- Open questions: agents must escalate, never answer ----------
  { key: "deck_from_packs", label: "Packs needed for a full 60-card deck", value: "", status: "needs_founder_input", isPublic: false, topics: ["deck", "pack", "energy"] },
  { key: "energy_in_packs", label: "Whether packs include energy cards", value: "", status: "needs_founder_input", isPublic: false, topics: ["energy", "pack"] },
  { key: "delivery", label: "Delivery / pickup arrangements", value: "", status: "needs_founder_input", isPublic: false, topics: ["delivery", "shipping"] },
  { key: "payment_methods", label: "Accepted payment methods", value: "", status: "needs_founder_input", isPublic: false, topics: ["payment"] },
  { key: "pull_rates", label: "Odds of a powerful card", value: "", status: "needs_founder_input", isPublic: false, topics: ["odds", "rare"] },
  { key: "returns", label: "Returns / refunds policy", value: "", status: "needs_founder_input", isPublic: false, topics: ["refund", "return"] },
  { key: "item_effects_in_game", label: "Exact in-game effect of items whose text doesn't map to a rule", value: "", status: "needs_founder_input", isPublic: false, topics: ["item"] },
];

export type FeatureStatus = "built_verified" | "built_untested" | "in_development" | "planned" | "not_available";
export const FEATURE_STATUS_LABEL: Record<FeatureStatus, string> = {
  built_verified: "Built and verified",
  built_untested: "Built but not tested",
  in_development: "In development",
  planned: "Planned",
  not_available: "Not available",
};
export interface Feature {
  key: string;
  name: string;
  status: FeatureStatus;
  customerFacing: boolean;
  keywords: string[];
  note: string;
}

/** Initial statuses reflect what exists in this codebase. Promote to "built_verified" only after testing on the live site. */
export const DEFAULT_FEATURES: Feature[] = [
  { key: "website", name: "Public website", status: "built_untested", customerFacing: true, keywords: ["website", "site"], note: "" },
  { key: "card_catalog", name: "Online card catalog (80 cards)", status: "built_untested", customerFacing: true, keywords: ["catalog", "card list", "see all cards"], note: "" },
  { key: "items_catalog", name: "Items catalog", status: "built_untested", customerFacing: true, keywords: ["items list"], note: "" },
  { key: "how_to_play", name: "How to Play guide", status: "built_untested", customerFacing: true, keywords: ["guide", "tutorial"], note: "" },
  { key: "whatsapp_ordering", name: "Ordering via WhatsApp", status: "built_untested", customerFacing: true, keywords: ["whatsapp"], note: "Orders are confirmed manually by the founder." },
  { key: "ai_assistant", name: "AI assistant on the website", status: "built_untested", customerFacing: true, keywords: ["assistant", "chatbot", "bot"], note: "" },
  { key: "online_payment", name: "Online payment / checkout", status: "not_available", customerFacing: true, keywords: ["pay online", "online payment", "upi", "card payment", "checkout", "credit card", "debit card", "paytm", "gpay", "google pay", "phonepe"], note: "There is no online checkout on the website." },
  { key: "order_tracking", name: "Order / shipping tracking", status: "not_available", customerFacing: true, keywords: ["track", "tracking", "shipment status"], note: "" },
  { key: "live_inventory", name: "Live stock levels", status: "not_available", customerFacing: true, keywords: ["in stock", "stock left", "inventory", "how many left"], note: "" },
  { key: "automated_fulfilment", name: "Automated order fulfilment", status: "not_available", customerFacing: true, keywords: ["automatic delivery", "automated delivery", "instant delivery"], note: "Delivery/pickup is arranged personally by the founder on WhatsApp." },
  { key: "digital_game", name: "Online / app version of the game", status: "not_available", customerFacing: true, keywords: ["app", "online game", "play online", "mobile game", "digital version", "video game"], note: "" },
  { key: "customer_accounts", name: "Customer accounts / login", status: "not_available", customerFacing: true, keywords: ["account", "sign up", "register", "login"], note: "" },
  { key: "tournaments", name: "Official tournaments", status: "not_available", customerFacing: true, keywords: ["tournament", "competition", "league", "championship"], note: "" },
  { key: "card_marketplace", name: "Card trading marketplace (customers selling or swapping cards)", status: "not_available", customerFacing: true, keywords: ["marketplace", "sell my cards", "trade cards with", "swap cards with"], note: "Buying single cards from Primal Beasts is available on the Singles page." },
  { key: "preorders", name: "Pre-orders / choosing the cards inside a pack", status: "not_available", customerFacing: true, keywords: ["pre-order", "preorder", "pick which cards in my pack", "guarantee", "guaranteed"], note: "Packs are a surprise. To get one exact card, buy it as a single on the Singles page." },
  { key: "single_cards", name: "Buying single cards (Singles page, ordered on WhatsApp)", status: "built_untested", customerFacing: true, keywords: [], note: "Fixed prices from the founder's formula. Availability is confirmed by the founder on WhatsApp." },
  { key: "admin_dashboard", name: "Founder admin dashboard", status: "built_untested", customerFacing: false, keywords: [], note: "" },
  { key: "agent_simulations", name: "Agent simulation testing", status: "built_untested", customerFacing: false, keywords: [], note: "" },
];

export const DEFAULT_SETTINGS = {
  official_price: 599,
  max_discount: 100,
  currency: "INR",
  whatsapp_number: process.env.WHATSAPP_NUMBER ?? "",
  customer_target: 100,
  launch_date: "2026-12-07",
};
export type Settings = typeof DEFAULT_SETTINGS;
