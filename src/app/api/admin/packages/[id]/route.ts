import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

const packageUpdateSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  tagline: z.string().trim().min(2).max(240).optional(),
  description: z.string().trim().max(2000).optional(),
  price_usd: z.number().positive().max(100000).optional(),
  nights: z.number().int().min(1).max(30).optional(),
  session_scope: z.string().trim().min(2).max(240).optional(),
  inclusions: z.array(z.string().trim().min(1)).optional(),
  is_featured: z.boolean().optional(),
  is_active: z.boolean().optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = packageUpdateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid package update.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const supabase = createAdminSupabaseClient();
    const { data, error } = await supabase
      .from("packages")
      .update(parsed.data)
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json(
        { error: error.message || "Failed to update package." },
        { status: 400 }
      );
    }

    return NextResponse.json({ package: data });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("[PATCH /api/admin/packages/[id]]", err);
    return NextResponse.json(
      { error: "Unable to update package." },
      { status: 500 }
    );
  }
}
