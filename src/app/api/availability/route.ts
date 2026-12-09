import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getStudioSettings } from "@/lib/settings";
import { computeMonthAvailability, getBogotaTodayIso } from "@/lib/availability";
import type { Artist, BlackoutDate } from "@/types/database";

const querySchema = z.object({
  month: z
    .string()
    .regex(/^\d{4}-\d{2}$/, "month must be YYYY-MM")
    .optional(),
  artistId: z.string().uuid().optional().nullable(),
});

export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const rawMonth = url.searchParams.get("month") ?? undefined;
    const rawArtistId = url.searchParams.get("artistId") || null;

    const parsed = querySchema.safeParse({
      month: rawMonth,
      artistId: rawArtistId,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid availability parameters.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const month = parsed.data.month || getBogotaTodayIso().slice(0, 7);
    const artistId = parsed.data.artistId ?? null;

    const supabase = createAdminSupabaseClient();
    const [settings, { data: artists }, { data: blackouts }, { data: bookings }] =
      await Promise.all([
        getStudioSettings(),
        supabase.from("artists").select("*").order("display_order"),
        supabase.from("blackout_dates").select("*"),
        supabase
          .from("bookings")
          .select("start_date, artist_id, status")
          .in("status", ["CONFIRMED", "RESCHEDULED"])
          .gte("start_date", `${month}-01`)
          .lte("start_date", `${month}-31`),
      ]);

    const days = computeMonthAvailability({
      month,
      artistId,
      artists: (artists || []) as Artist[],
      blackouts: (blackouts || []) as BlackoutDate[],
      confirmedBookings: bookings || [],
      settings,
    });

    return NextResponse.json({
      month,
      artistId,
      minLeadDays: settings.min_lead_days,
      days,
    });
  } catch (err) {
    console.error("[GET /api/availability]", err);
    return NextResponse.json(
      { error: "Unable to load studio availability." },
      { status: 500 }
    );
  }
}
