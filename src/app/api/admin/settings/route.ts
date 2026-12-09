import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

const settingsSchema = z.object({
  min_lead_days: z.number().int().min(1).max(365).optional(),
  max_daily_studio_bookings: z.number().int().min(1).max(50).optional(),
  max_daily_artist_bookings: z.number().int().min(1).max(10).optional(),
  deposit_percentage: z.number().min(5).max(100).optional(),
  usd_to_cop_rate: z.number().min(1000).max(20000).optional(),
  consultation_hours_cot: z
    .object({
      days: z.array(z.number().int().min(0).max(6)).min(1),
      start: z.string().regex(/^\d{2}:\d{2}$/),
      end: z.string().regex(/^\d{2}:\d{2}$/),
    })
    .optional(),
  consultation_duration_minutes: z.number().int().min(15).max(120).optional(),
  default_meeting_url: z.string().url().optional(),
});

export async function PATCH(request: NextRequest) {
  try {
    await requireAdmin();
    const body = await request.json();
    const parsed = settingsSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid studio settings.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const entries = Object.entries(parsed.data).filter(
      ([, v]) => v !== undefined
    );

    if (entries.length === 0) {
      return NextResponse.json({ updated: true });
    }

    const supabase = createAdminSupabaseClient();
    const rows = entries.map(([key, value]) => ({
      key,
      value,
      updated_at: new Date().toISOString(),
    }));

    const { error } = await supabase
      .from("studio_settings")
      .upsert(rows, { onConflict: "key" });

    if (error) {
      return NextResponse.json(
        { error: error.message || "Unable to save settings." },
        { status: 500 }
      );
    }

    return NextResponse.json({ updated: true });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("[PATCH /api/admin/settings]", err);
    return NextResponse.json(
      { error: "Unable to save settings." },
      { status: 500 }
    );
  }
}
