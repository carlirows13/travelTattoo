import { NextRequest, NextResponse } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { generateConsultationIcs } from "@/lib/ics";

export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const reference = url.searchParams.get("reference")?.trim() || "";
    const token = url.searchParams.get("token")?.trim() || "";

    if (!reference || !token) {
      return NextResponse.json(
        { error: "Missing booking reference or token." },
        { status: 400 }
      );
    }

    const supabase = createAdminSupabaseClient();
    const { data: booking } = await supabase
      .from("bookings")
      .select(
        "id, reference_code, client_name, client_email, start_date, package_id, artist_id"
      )
      .eq("reference_code", reference)
      .eq("confirmation_token", token)
      .maybeSingle();

    if (!booking) {
      return NextResponse.json({ error: "Booking not found." }, { status: 404 });
    }

    const { data: consultation } = await supabase
      .from("consultations")
      .select("*")
      .eq("booking_id", booking.id)
      .maybeSingle();

    if (!consultation) {
      return NextResponse.json(
        { error: "No scheduled consultation found for this booking." },
        { status: 404 }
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

    const icsContent = generateConsultationIcs({
      uid: consultation.id,
      bookingReference: booking.reference_code,
      clientName: booking.client_name,
      clientEmail: booking.client_email,
      artistName: artist?.name || "Studio Best Match Specialist",
      packageName: pkg?.name || "TravelTattoo Bogotá Package",
      tattooStartDate: booking.start_date,
      startUtc: consultation.scheduled_start_utc,
      endUtc: consultation.scheduled_end_utc,
      meetingUrl: consultation.meeting_url,
    });

    return new NextResponse(icsContent, {
      status: 200,
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": `attachment; filename="TravelTattoo-Consultation-${booking.reference_code}.ics"`,
      },
    });
  } catch (err) {
    console.error("[GET /api/consultations/ics]", err);
    return NextResponse.json(
      { error: "Unable to generate calendar invite." },
      { status: 500 }
    );
  }
}
