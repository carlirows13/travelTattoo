import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";

export async function GET() {
  try {
    await requireAdmin();

    const res = await fetch("https://open.er-api.com/v6/latest/USD", {
      cache: "no-store",
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: "Live exchange rate provider returned an error." },
        { status: 502 }
      );
    }

    const json = (await res.json()) as {
      rates?: { COP?: number };
      time_last_update_utc?: string;
    };

    const copRate = json.rates?.COP;
    if (!copRate || !Number.isFinite(copRate)) {
      return NextResponse.json(
        { error: "COP rate missing from exchange rate response." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      rate: Math.round(copRate),
      rawRate: copRate,
      updatedAtUtc: json.time_last_update_utc || new Date().toISOString(),
      source: "open.er-api.com",
    });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("[GET /api/admin/exchange-rate/live]", err);
    return NextResponse.json(
      { error: "Unable to fetch live USD→COP rate." },
      { status: 500 }
    );
  }
}
