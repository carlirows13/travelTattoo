import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

const updateArtistSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  role_title: z.string().trim().min(2).max(160).optional(),
  bio: z.string().trim().min(10).max(3000).optional(),
  styles: z.array(z.string().trim().min(1)).min(1).optional(),
  awards: z.array(z.string().trim()).optional(),
  avatar_url: z.string().trim().optional(),
  portfolio_urls: z.array(z.string().trim()).optional(),
  is_owner: z.boolean().optional(),
  is_active: z.boolean().optional(),
  daily_available: z.boolean().optional(),
  max_daily_bookings: z.number().int().min(1).max(5).optional(),
  display_order: z.number().int().min(1).max(999).optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateArtistSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid artist update data.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const supabase = createAdminSupabaseClient();
    const { data, error } = await supabase
      .from("artists")
      .update(parsed.data)
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json(
        { error: error.message || "Unable to update artist." },
        { status: 400 }
      );
    }

    return NextResponse.json({ artist: data });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("[PATCH /api/admin/artists/[id]]", err);
    return NextResponse.json(
      { error: "Unable to update artist." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const supabase = createAdminSupabaseClient();

    const { error } = await supabase.from("artists").delete().eq("id", id);
    if (error) {
      return NextResponse.json(
        { error: error.message || "Unable to delete artist." },
        { status: 400 }
      );
    }

    return NextResponse.json({ deleted: true });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("[DELETE /api/admin/artists/[id]]", err);
    return NextResponse.json(
      { error: "Unable to delete artist." },
      { status: 500 }
    );
  }
}
