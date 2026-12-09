import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getStudioSettings } from "@/lib/settings";
import { generateConsultationSlots } from "@/lib/consultations";
import { generateConsultationIcs } from "@/lib/ics";
import { sendConsultationScheduledEmails } from "@/lib/email";
import type { BlackoutDate } from "@/types/database";

const scheduleSchema = z.object({
  reference: z.string().trim().min(3),
  token: z.string().trim().min(10),
  slotStartUtc: z.string().datetime(),
  clientTimezone: z.string().trim().min(2).max(100),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = scheduleSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid consultation selection.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { reference, token, slotStartUtc, clientTimezone } = parsed.data;
    const normalizedSlotStart = new Date(slotStartUtc).toISOString();
    const supabase = createAdminSupabaseClient();

    const { data: booking } = await supabase
      .from("bookings")
      .select("*")
      .eq("reference_code", reference)
      .eq("confirmation_token", token)
      .maybeSingle();

    if (!booking) {
      return NextResponse.json({ error: "Booking not found." }, { status: 404 });
    }

    if (booking.status !== "CONFIRMED" && booking.status !== "RESCHEDULED") {
      return NextResponse.json(
        {
          error:
            "Virtual consultation scheduling requires a confirmed 25% deposit.",
        },
        { status: 403 }
      );
    }

    const { data: existingForBooking } = await supabase
      .from("consultations")
      .select("*")
      .eq("booking_id", booking.id)
      .maybeSingle();

    if (existingForBooking) {
      return NextResponse.json({
        consultation: existingForBooking,
        alreadyScheduled: true,
      });
    }

    const [settings, { data: blackouts }, { data: bookedConsultations }] =
      await Promise.all([
        getStudioSettings(),
        supabase.from("blackout_dates").select("*").is("artist_id", null),
        supabase
          .from("consultations")
          .select("scheduled_start_utc")
          .in("status", ["SCHEDULED", "RESCHEDULED"])
          .gte("scheduled_start_utc", new Date().toISOString()),
      ]);

    const availableSlots = generateConsultationSlots({
      settings,
      blackouts: (blackouts || []) as BlackoutDate[],
      bookedStartUtcs: (bookedConsultations || []).map(
        (c) => c.scheduled_start_utc
      ),
      daysAhead: 21,
    });

    const chosenSlot = availableSlots.find(
      (s) => s.startUtc === normalizedSlotStart
    );

    if (!chosenSlot) {
      return NextResponse.json(
        {
          error:
            "That consultation slot is no longer available. Please select another time.",
        },
        { status: 409 }
      );
    }

    const meetingUrl =
      settings.default_meeting_url ||
      process.env.DEFAULT_CONSULTATION_MEETING_URL ||
      "https://meet.google.com/traveltattoo-consult";

    const { data: created, error: insertError } = await supabase
      .from("consultations")
      .insert({
        booking_id: booking.id,
        scheduled_start_utc: chosenSlot.startUtc,
        scheduled_end_utc: chosenSlot.endUtc,
        client_timezone: clientTimezone,
        meeting_url: meetingUrl,
        status: "SCHEDULED",
      })
      .select("*")
      .single();

    if (insertError) {
      if (insertError.code === "23505") {
        return NextResponse.json(
          {
            error:
              "This time slot was just reserved by another client. Please choose another time.",
          },
          { status: 409 }
        );
      }
      console.error("[Consultation insert]", insertError);
      return NextResponse.json(
        { error: "Unable to schedule consultation." },
        { status: 500 }
      );
    }

    const [{ data: pkg }, { data: artist }] = await Promise.all([
      supabase
        .from("packages")
        .select("name")
        .eq("id", booking.package_id)
        .maybeSingle(),
      booking.artist_id
        ? supabase
            .from("artists")
            .select("name")
            .eq("id", booking.artist_id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

    const packageName = pkg?.name || "TravelTattoo Bogotá Package";
    const artistName = artist?.name || "Studio Best Match Specialist";

    const icsContent = generateConsultationIcs({
      uid: created.id,
      bookingReference: booking.reference_code,
      clientName: booking.client_name,
      clientEmail: booking.client_email,
      artistName,
      packageName,
      tattooStartDate: booking.start_date,
      startUtc: created.scheduled_start_utc,
      endUtc: created.scheduled_end_utc,
      meetingUrl: created.meeting_url,
    });

    await sendConsultationScheduledEmails({
      referenceCode: booking.reference_code,
      clientName: booking.client_name,
      clientEmail: booking.client_email,
      artistName,
      packageName,
      tattooStartDate: booking.start_date,
      scheduledStartUtc: created.scheduled_start_utc,
      clientTimezone,
      meetingUrl: created.meeting_url,
      icsContent,
    });

    return NextResponse.json({
      consultation: created,
    });
  } catch (err) {
    console.error("[POST /api/consultations/schedule]", err);
    return NextResponse.json(
      { error: "Unable to schedule consultation." },
      { status: 500 }
    );
  }
}
