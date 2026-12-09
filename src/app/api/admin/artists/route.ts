import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

const createArtistSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, and hyphens"),
  role_title: z.string().trim().min(2).max(160),
  bio: z.string().trim().min(10).max(3000),
  styles: z.array(z.string().trim().min(1)).min(1),
  awards: z.array(z.string().trim()).default([]),
  avatar_url: z.string().trim().default(""),
  portfolio_urls: z.array(z.string().trim()).default([]),
  is_owner: z.boolean().default(false),
  is_active: z.boolean().default(true),
  daily_available: z.boolean().default(true),
  max_daily_bookings: z.number().int().min(1).max(5).default(1),
  display_order: z.number().int().min(1).max(999).default(50),
});

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();
    const body = await request.json();
    const parsed = createArtistSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid artist data.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const supabase = createAdminSupabaseClient();
    const { data, error } = await supabase
      .from("artists")
      .insert(parsed.data)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json(
        { error: error.message || "Unable to create artist." },
        { status: 400 }
      );
    }

    return NextResponse.json({ artist: data }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("[POST /api/admin/artists]", err);
    return NextResponse.json(
      { error: "Unable to create artist." },
      { status: 500 }
    );
  }
}
