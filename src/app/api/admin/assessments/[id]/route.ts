import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

const statusSchema = z.object({
  status: z.enum(["NEW", "CONTACTED", "CONVERTED", "ARCHIVED"]),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = statusSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid status." }, { status: 400 });
    }

    const supabase = createAdminSupabaseClient();
    const { error } = await supabase
      .from("assessments")
      .update({ status: parsed.data.status })
      .eq("id", id);

    if (error) {
      return NextResponse.json(
        { error: "Unable to update assessment status." },
        { status: 500 }
      );
    }

    return NextResponse.json({ updated: true });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json(
      { error: "Unable to update assessment." },
      { status: 500 }
    );
  }
}
