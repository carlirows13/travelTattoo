import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { confirmBookingManually } from "@/lib/bookings-service";

const markPaidSchema = z.object({
  note: z.string().trim().max(500).optional(),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    const { id } = await context.params;
    const body = await request.json().catch(() => ({}));
    const parsed = markPaidSchema.safeParse(body);

    const result = await confirmBookingManually({
      bookingId: id,
      adminEmail: admin.email,
      note: parsed.success ? parsed.data.note : undefined,
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error || "Unable to confirm booking." },
        { status: 404 }
      );
    }

    return NextResponse.json({ confirmed: true });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("[POST /api/admin/bookings/[id]/mark-paid]", err);
    return NextResponse.json(
      { error: "Unable to mark booking paid." },
      { status: 500 }
    );
  }
}
