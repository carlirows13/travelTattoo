import { NextRequest, NextResponse } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getStudioSettings } from "@/lib/settings";
import { generateConsultationSlots } from "@/lib/consultations";
import type { BlackoutDate } from "@/types/database";

const CONFIRMED_STATES = new Set(["CONFIRMED", "RESCHEDULED", "COMPLETED"]);

export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const reference = url.searchParams.get("reference")?.trim() || "";
    const token = url.searchParams.get("token")?.trim() || "";

    if (!reference || !token) {
      return NextResponse.json(
        { error: "Missing booking reference or confirmation token." },
        { status: 400 }
      );
    }

    const supabase = createAdminSupabaseClient();
    const { data: booking } = await supabase
      .from("bookings")
      .select("id, status")
      .eq("reference_code", reference)
      .eq("confirmation_token", token)
      .maybeSingle();

    if (!booking) {
      return NextResponse.json({ error: "Booking not found." }, { status: 404 });
    }

    if (!CONFIRMED_STATES.has(booking.status)) {
      return NextResponse.json(
        {
          error:
            "Virtual consultation scheduling unlocks strictly after your 25% deposit is confirmed.",
        },
        { status: 403 }
      );
    }

    const [settings, { data: blackouts }, { data: existingConsultations }] =
      await Promise.all([
        getStudioSettings(),
        supabase.from("blackout_dates").select("*").is("artist_id", null),
        supabase
          .from("consultations")
          .select("scheduled_start_utc")
          .in("status", ["SCHEDULED", "RESCHEDULED"])
          .gte("scheduled_start_utc", new Date().toISOString()),
      ]);

    const slots = generateConsultationSlots({
      settings,
      blackouts: (blackouts || []) as BlackoutDate[],
      bookedStartUtcs: (existingConsultations || []).map(
        (c) => c.scheduled_start_utc
      ),
      daysAhead: 21,
    });

    return NextResponse.json({
      durationMinutes: settings.consultation_duration_minutes,
      studioHoursCot: settings.consultation_hours_cot,
      slots,
    });
  } catch (err) {
    console.error("[GET /api/consultations/slots]", err);
    return NextResponse.json(
      { error: "Unable to load consultation slots." },
      { status: 500 }
    );
  }
}
