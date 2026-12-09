import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

const patchBookingSchema = z.object({
  status: z
    .enum([
      "PENDING_PAYMENT",
      "CONFIRMED",
      "PAYMENT_FAILED",
      "RESCHEDULED",
      "CANCELLED",
      "COMPLETED",
    ])
    .optional(),
  start_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  internal_notes: z.string().max(4000).optional(),
  consultation_meeting_url: z.string().url().optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = patchBookingSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid booking update payload.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const supabase = createAdminSupabaseClient();
    const updates: Record<string, unknown> = {};

    if (parsed.data.status !== undefined) updates.status = parsed.data.status;
    if (parsed.data.start_date !== undefined)
      updates.start_date = parsed.data.start_date;
    if (parsed.data.internal_notes !== undefined)
      updates.internal_notes = parsed.data.internal_notes;

    if (Object.keys(updates).length > 0) {
      const { error } = await supabase
        .from("bookings")
        .update(updates)
        .eq("id", id);

      if (error) {
        return NextResponse.json(
          { error: "Failed to update booking." },
          { status: 500 }
        );
      }
    }

    if (parsed.data.consultation_meeting_url) {
      await supabase
        .from("consultations")
        .update({ meeting_url: parsed.data.consultation_meeting_url })
        .eq("booking_id", id);
    }

    return NextResponse.json({ updated: true });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("[PATCH /api/admin/bookings/[id]]", err);
    return NextResponse.json(
      { error: "Unable to update booking." },
      { status: 500 }
    );
  }
}
