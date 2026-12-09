import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

const blackoutSchema = z.object({
  artist_id: z.string().uuid().nullable().optional().default(null),
  blocked_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  reason: z.string().trim().max(240).optional().default(""),
});

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();
    const body = await request.json();
    const parsed = blackoutSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid blackout date.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const supabase = createAdminSupabaseClient();
    const { data, error } = await supabase
      .from("blackout_dates")
      .insert(parsed.data)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json(
        { error: error.message || "Unable to add blackout date." },
        { status: 400 }
      );
    }

    return NextResponse.json({ blackout: data }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("[POST /api/admin/blackouts]", err);
    return NextResponse.json(
      { error: "Unable to add blackout date." },
      { status: 500 }
    );
  }
}
