import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { sendInquiryNotificationEmail } from "@/lib/email";

const inquirySchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(120),
  email: z.string().trim().email("Valid email is required").max(180),
  location: z.string().trim().min(2, "City & country are required").max(120),
  preferredStyle: z.string().trim().max(100).optional().default(""),
  preferredMonth: z.string().trim().max(60).optional().default(""),
  requestedDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .nullable()
    .default(null),
  requestedArtistId: z.string().uuid().optional().nullable().default(null),
  message: z
    .string()
    .trim()
    .min(10, "Please include a brief message (at least 10 characters)")
    .max(3000),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = inquirySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please check your inquiry fields.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const supabase = createAdminSupabaseClient();

    let requestedArtistName: string | null = null;
    if (input.requestedArtistId) {
      const { data: artist } = await supabase
        .from("artists")
        .select("name")
        .eq("id", input.requestedArtistId)
        .maybeSingle();
      requestedArtistName = artist?.name || null;
    }

    const { error } = await supabase.from("inquiries").insert({
      name: input.name,
      email: input.email,
      location: input.location,
      preferred_style: input.preferredStyle,
      preferred_month: input.preferredMonth,
      requested_date: input.requestedDate,
      requested_artist_id: input.requestedArtistId,
      message: input.message,
      status: "NEW",
    });

    if (error) {
      console.error("[POST /api/inquiries]", error);
      return NextResponse.json(
        { error: "Unable to submit inquiry." },
        { status: 500 }
      );
    }

    await sendInquiryNotificationEmail({
      name: input.name,
      email: input.email,
      location: input.location,
      preferredStyle: input.preferredStyle,
      preferredMonth: input.preferredMonth,
      requestedDate: input.requestedDate,
      requestedArtistName,
      message: input.message,
    });

    return NextResponse.json({
      submitted: true,
      message:
        "Thank you. A TravelTattoo coordinator in Bogotá will respond within 24 hours.",
    });
  } catch (err) {
    console.error("[POST /api/inquiries]", err);
    return NextResponse.json(
      { error: "Unable to submit inquiry." },
      { status: 500 }
    );
  }
}
