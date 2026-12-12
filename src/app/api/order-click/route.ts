import { NextResponse } from "next/server";
import { dbConfigured, query } from "@/lib/db";
import { rateLimit } from "@/lib/repo";

export const dynamic = "force-dynamic";

/** Anonymous daily counter of Order-button taps. Stores no personal data. */
export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (dbConfigured() && (await rateLimit("order-click", ip, 10, 3600))) {
    try {
      await query(
        "insert into order_clicks(day, source, count) values (current_date, 'site', 1) on conflict (day, source) do update set count = order_clicks.count + 1",
      );
    } catch (e) {
      console.error("[order-click]", (e as Error).message);
    }
  }
  return new NextResponse(null, { status: 204 });
}
