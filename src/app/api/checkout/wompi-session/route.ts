import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getStudioSettings } from "@/lib/settings";
import { evaluateDateAvailability } from "@/lib/availability";
import {
  calculateBookingPricing,
  computeWompiIntegritySignature,
  generateBookingReference,
  generateConfirmationToken,
  isPublicRedirectUrl,
  parseWompiPhone,
  verifyWompiMerchantKey,
} from "@/lib/wompi";
import { POLICY_VERSION } from "@/lib/constants";
import type { Addon, Artist, BlackoutDate, Package } from "@/types/database";

const checkoutSchema = z.object({
  packageId: z.string().uuid("Select a valid package"),
  artistId: z.string().uuid().nullable().optional(),
  assessmentId: z.string().uuid().nullable().optional(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid start date"),
  addonIds: z.array(z.string().uuid()).default([]),
  clientName: z.string().trim().min(2, "Full name is required").max(120),
  clientEmail: z.string().trim().email("Valid email is required").max(180),
  clientPhone: z.string().trim().min(7, "Phone or WhatsApp number is required").max(40),
  clientLocation: z.string().trim().min(2, "City & country are required").max(120),
  policyAccepted: z.literal(true, {
    errorMap: () => ({
      message: "You must accept the Deposit, Cancellation & Travel Agreement.",
    }),
  }),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = checkoutSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid booking details.",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const publicKey = process.env.NEXT_PUBLIC_WOMPI_PUBLIC_KEY;
    const integritySecret = process.env.WOMPI_INTEGRITY_SECRET;

    if (!publicKey || !integritySecret) {
      return NextResponse.json(
        {
          error:
            "Wompi checkout keys are not configured on the server yet. Please set NEXT_PUBLIC_WOMPI_PUBLIC_KEY and WOMPI_INTEGRITY_SECRET.",
        },
        { status: 500 }
      );
    }

    const merchantCheck = await verifyWompiMerchantKey(publicKey);
    if (!merchantCheck.valid) {
      return NextResponse.json(
        {
          error: `Wompi rejected NEXT_PUBLIC_WOMPI_PUBLIC_KEY (${merchantCheck.reason}). Verify your Sandbox/Production keys in .env.local and ensure WOMPI_API_BASE_URL matches the key environment.`,
        },
        { status: 502 }
      );
    }

    const supabase = createAdminSupabaseClient();

    const [
      settings,
      { data: pkgData },
      { data: artistsData },
      { data: addonsData },
      { data: blackoutsData },
      { data: dayBookings },
    ] = await Promise.all([
      getStudioSettings(),
      supabase
        .from("packages")
        .select("*")
        .eq("id", input.packageId)
        .eq("is_active", true)
        .maybeSingle(),
      supabase.from("artists").select("*"),
      input.addonIds.length > 0
        ? supabase
            .from("addons")
            .select("*")
            .in("id", input.addonIds)
            .eq("is_active", true)
        : Promise.resolve({ data: [] }),
      supabase.from("blackout_dates").select("*"),
      supabase
        .from("bookings")
        .select("start_date, artist_id, status")
        .eq("start_date", input.startDate)
        .in("status", ["CONFIRMED", "RESCHEDULED"]),
    ]);

    if (!pkgData) {
      return NextResponse.json(
        { error: "Selected package is unavailable." },
        { status: 404 }
      );
    }

    const pkg = pkgData as Package;
    const artists = (artistsData || []) as Artist[];
    const selectedAddons = (addonsData || []) as Addon[];

    if (input.artistId) {
      const chosenArtist = artists.find((a) => a.id === input.artistId);
      if (!chosenArtist || !chosenArtist.is_active) {
        return NextResponse.json(
          { error: "Selected artist is unavailable." },
          { status: 404 }
        );
      }
    }

    // Re-verify date availability strictly server-side
    const availability = evaluateDateAvailability({
      dateIso: input.startDate,
      artistId: input.artistId ?? null,
      artists,
      blackouts: (blackoutsData || []) as BlackoutDate[],
      confirmedBookings: dayBookings || [],
      settings,
    });

    if (!availability.available) {
      return NextResponse.json(
        {
          error:
            availability.reason ||
            "Selected start date is no longer available. Please choose another date or message our concierge.",
          availability,
        },
        { status: 409 }
      );
    }

    // Compute exact USD & COP pricing strictly on the server
    const addonsPriceUsd = selectedAddons.reduce(
      (sum, addon) => sum + Number(addon.price_usd),
      0
    );

    const pricing = calculateBookingPricing({
      packagePriceUsd: Number(pkg.price_usd),
      addonsPriceUsd,
      depositPercentage: settings.deposit_percentage,
      exchangeRateCop: settings.usd_to_cop_rate,
    });

    const referenceCode = generateBookingReference();
    const confirmationToken = generateConfirmationToken();

    const forwardedFor = request.headers.get("x-forwarded-for");
    const clientIp = forwardedFor
      ? forwardedFor.split(",")[0].trim()
      : request.headers.get("x-real-ip") || "";
    const clientUserAgent = request.headers.get("user-agent") || "";

    const { error: insertError } = await supabase.from("bookings").insert({
      reference_code: referenceCode,
      confirmation_token: confirmationToken,
      package_id: pkg.id,
      artist_id: input.artistId ?? null,
      assessment_id: input.assessmentId ?? null,
      start_date: input.startDate,
      addon_ids: selectedAddons.map((a) => a.id),
      package_price_usd: pricing.packagePriceUsd,
      addons_price_usd: pricing.addonsPriceUsd,
      total_price_usd: pricing.totalPriceUsd,
      deposit_amount_usd: pricing.depositAmountUsd,
      exchange_rate_cop: pricing.exchangeRateCop,
      deposit_amount_cop_cents: pricing.depositAmountCopCents,
      balance_due_usd: pricing.balanceDueUsd,
      client_name: input.clientName,
      client_email: input.clientEmail,
      client_phone: input.clientPhone,
      client_location: input.clientLocation,
      status: "PENDING_PAYMENT",
      policy_version: POLICY_VERSION,
      policy_accepted_at: new Date().toISOString(),
      client_ip: clientIp,
      client_user_agent: clientUserAgent,
    });

    if (insertError) {
      console.error("[Checkout booking insert]", insertError);
      return NextResponse.json(
        { error: "Unable to initiate booking reservation." },
        { status: 500 }
      );
    }

    const integritySignature = computeWompiIntegritySignature({
      reference: referenceCode,
      amountInCents: pricing.depositAmountCopCents,
      currency: "COP",
      integritySecret,
    });

    const appUrl =
      process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
      new URL(request.url).origin;

    const candidateRedirectUrl = `${appUrl}/booking/confirmation?reference=${encodeURIComponent(
      referenceCode
    )}&token=${encodeURIComponent(confirmationToken)}`;

    const redirectUrl = isPublicRedirectUrl(candidateRedirectUrl)
      ? candidateRedirectUrl
      : undefined;

    const parsedPhone = parseWompiPhone(input.clientPhone);

    return NextResponse.json({
      reference: referenceCode,
      confirmationToken,
      amountInCents: pricing.depositAmountCopCents,
      currency: "COP",
      integritySignature,
      publicKey,
      ...(redirectUrl ? { redirectUrl } : {}),
      pricing,
      customerData: {
        email: input.clientEmail,
        fullName: input.clientName,
        ...(parsedPhone
          ? {
              phoneNumber: parsedPhone.phoneNumber,
              phoneNumberPrefix: parsedPhone.phoneNumberPrefix,
            }
          : {}),
      },
    });
  } catch (err) {
    console.error("[POST /api/checkout/wompi-session]", err);
    return NextResponse.json(
      { error: "Unable to initialize Wompi checkout session." },
      { status: 500 }
    );
  }
}
