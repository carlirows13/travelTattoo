import { NextRequest, NextResponse } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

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
    const { data: booking, error } = await supabase
      .from("bookings")
      .select(
        "id, reference_code, package_id, artist_id, start_date, addon_ids, package_price_usd, addons_price_usd, total_price_usd, deposit_amount_usd, exchange_rate_cop, deposit_amount_cop_cents, balance_due_usd, client_name, client_email, client_phone, client_location, status, policy_version, policy_accepted_at, created_at"
      )
      .eq("reference_code", reference)
      .eq("confirmation_token", token)
      .maybeSingle();

    if (error || !booking) {
      return NextResponse.json({ error: "Booking not found." }, { status: 404 });
    }

    const [
      { data: pkg },
      { data: artist },
      { data: addons },
      { data: payment },
      { data: consultation },
    ] = await Promise.all([
      supabase
        .from("packages")
        .select("id, name, slug, nights, session_scope")
        .eq("id", booking.package_id)
        .maybeSingle(),
      booking.artist_id
        ? supabase
            .from("artists")
            .select("id, name, slug, role_title, avatar_url")
            .eq("id", booking.artist_id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      booking.addon_ids && booking.addon_ids.length > 0
        ? supabase
            .from("addons")
            .select("id, name, price_usd")
            .in("id", booking.addon_ids)
        : Promise.resolve({ data: [] }),
      supabase
        .from("payments")
        .select(
          "provider, wompi_transaction_id, payment_method_type, amount_in_cents, currency, status, created_at"
        )
        .eq("booking_id", booking.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("consultations")
        .select(
          "id, scheduled_start_utc, scheduled_end_utc, client_timezone, meeting_url, status"
        )
        .eq("booking_id", booking.id)
        .maybeSingle(),
    ]);

    return NextResponse.json({
      booking,
      package: pkg,
      artist,
      addons: addons || [],
      payment,
      consultation,
    });
  } catch (err) {
    console.error("[GET /api/bookings/status]", err);
    return NextResponse.json(
      { error: "Unable to load booking status." },
      { status: 500 }
    );
  }
}
