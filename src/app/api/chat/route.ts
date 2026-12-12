import { NextResponse } from "next/server";
import { z } from "zod";
import { loadRefereeDeps } from "@/lib/agents";
import { handleCustomerMessage } from "@/lib/agents/referee";
import { rateLimit } from "@/lib/repo";

export const dynamic = "force-dynamic";

const Body = z.object({
  message: z.string().trim().min(1).max(1000),
  conversationId: z.string().uuid().nullable().optional(),
});

export async function POST(req: Request) {
  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Please type a question (up to 1000 characters)." }, { status: 400 });
  }
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
  if (!(await rateLimit("chat", ip, 20, 600))) {
    return NextResponse.json({ error: "You're sending messages very quickly. Please wait a few minutes, or message us on WhatsApp." }, { status: 429 });
  }
  try {
    const deps = await loadRefereeDeps();
    const r = await handleCustomerMessage({ conversationId: body.conversationId ?? null, message: body.message, source: "customer" }, deps);
    // Only the reply and conversation id go back to the browser — never internal traces, policies or agent data.
    return NextResponse.json({ reply: r.reply, conversationId: r.conversationId });
  } catch (e) {
    console.error("[chat]", e);
    return NextResponse.json({ error: "The guide is unavailable right now. Please message us on WhatsApp." }, { status: 500 });
  }
}
