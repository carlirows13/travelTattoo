import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { fetchWompiTransaction } from "@/lib/wompi";
import { processWompiTransactionUpdate } from "@/lib/bookings-service";

const verifySchema = z.object({
  reference: z.string().trim().min(3),
  token: z.string().trim().min(10),
  transactionId: z.string().trim().min(3),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = verifySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid verification parameters." },
        { status: 400 }
      );
    }

    const { reference, token, transactionId } = parsed.data;
    const supabase = createAdminSupabaseClient();

    const { data: booking } = await supabase
      .from("bookings")
      .select("id, reference_code, confirmation_token, status")
      .eq("reference_code", reference)
      .eq("confirmation_token", token)
      .maybeSingle();

    if (!booking) {
      return NextResponse.json({ error: "Booking not found." }, { status: 404 });
    }

    const transaction = await fetchWompiTransaction(transactionId);

    if (transaction.reference !== booking.reference_code) {
      return NextResponse.json(
        { error: "Transaction reference does not match this booking." },
        { status: 400 }
      );
    }

    const syncResult = await processWompiTransactionUpdate({
      transaction,
      rawPayload: {
        source: "verify_wompi_fallback",
        transaction,
      },
    });

    return NextResponse.json({
      verified: true,
      wompiStatus: transaction.status,
      bookingStatus: syncResult?.newStatus ?? booking.status,
    });
  } catch (err) {
    console.error("[POST /api/bookings/verify-wompi]", err);
    return NextResponse.json(
      { error: "Unable to verify Wompi transaction." },
      { status: 500 }
    );
  }
}
