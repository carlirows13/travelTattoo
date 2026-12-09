import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { sendBookingConfirmedEmails } from "@/lib/email";
import type { WompiTransactionResponse } from "@/lib/wompi";

export interface TransactionSyncResult {
  bookingId: string;
  referenceCode: string;
  previousStatus: string;
  newStatus: string;
  alreadyConfirmed: boolean;
}

/**
 * Idempotently records a Wompi payment transaction and transitions the booking status.
 * Called from both `/api/webhooks/wompi` and `/api/bookings/verify-wompi`.
 */
export async function processWompiTransactionUpdate(params: {
  transaction: WompiTransactionResponse;
  rawPayload: Record<string, unknown>;
}): Promise<TransactionSyncResult | null> {
  const { transaction, rawPayload } = params;
  const supabase = createAdminSupabaseClient();

  const { data: booking, error: bookingError } = await supabase
    .from("bookings")
    .select(
      "id, reference_code, confirmation_token, status, start_date, deposit_amount_usd, deposit_amount_cop_cents, balance_due_usd, client_name, client_email, client_phone, client_location, package_id, artist_id"
    )
    .eq("reference_code", transaction.reference)
    .maybeSingle();

  if (bookingError || !booking) {
    return null;
  }

  // Validate currency & minimum expected amount on APPROVED
  const normalizedTxStatus = (transaction.status || "").toUpperCase();
  const amountMatches =
    Number(transaction.amount_in_cents) === Number(booking.deposit_amount_cop_cents) &&
    (transaction.currency || "").toUpperCase() === "COP";

  // Idempotent payment record upsert keyed by wompi_transaction_id
  await supabase.from("payments").upsert(
    {
      booking_id: booking.id,
      provider: "wompi",
      wompi_transaction_id: transaction.id,
      wompi_reference: transaction.reference,
      payment_method_type: transaction.payment_method_type || "",
      amount_in_cents: Number(transaction.amount_in_cents || 0),
      currency: transaction.currency || "COP",
      status: normalizedTxStatus,
      raw_webhook_payload: rawPayload,
    },
    { onConflict: "wompi_transaction_id" }
  );

  // If already confirmed, ignore duplicate APPROVED updates
  if (booking.status === "CONFIRMED" && normalizedTxStatus === "APPROVED") {
    return {
      bookingId: booking.id,
      referenceCode: booking.reference_code,
      previousStatus: booking.status,
      newStatus: booking.status,
      alreadyConfirmed: true,
    };
  }

  let nextStatus = booking.status;

  if (normalizedTxStatus === "APPROVED") {
    if (!amountMatches) {
      console.error(
        `[Wompi] Amount/currency mismatch for ${booking.reference_code}: expected ${booking.deposit_amount_cop_cents} COP, got ${transaction.amount_in_cents} ${transaction.currency}`
      );
      return {
        bookingId: booking.id,
        referenceCode: booking.reference_code,
        previousStatus: booking.status,
        newStatus: booking.status,
        alreadyConfirmed: false,
      };
    }
    nextStatus = "CONFIRMED";
  } else if (
    normalizedTxStatus === "DECLINED" ||
    normalizedTxStatus === "VOIDED" ||
    normalizedTxStatus === "ERROR"
  ) {
    if (booking.status === "PENDING_PAYMENT") {
      nextStatus = "PAYMENT_FAILED";
    }
  }

  if (nextStatus !== booking.status) {
    await supabase
      .from("bookings")
      .update({ status: nextStatus })
      .eq("id", booking.id);
  }

  if (nextStatus === "CONFIRMED" && booking.status !== "CONFIRMED") {
    const [{ data: pkg }, { data: artist }] = await Promise.all([
      supabase
        .from("packages")
        .select("name")
        .eq("id", booking.package_id)
        .maybeSingle(),
      booking.artist_id
        ? supabase
            .from("artists")
            .select("name")
            .eq("id", booking.artist_id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

    await sendBookingConfirmedEmails({
      referenceCode: booking.reference_code,
      confirmationToken: booking.confirmation_token,
      clientName: booking.client_name,
      clientEmail: booking.client_email,
      clientPhone: booking.client_phone,
      clientLocation: booking.client_location,
      packageName: pkg?.name || "TravelTattoo Bogotá Package",
      artistName: artist?.name || "Studio Best Match Specialist",
      startDate: booking.start_date,
      depositUsd: Number(booking.deposit_amount_usd),
      depositCopCents: Number(booking.deposit_amount_cop_cents),
      balanceDueUsd: Number(booking.balance_due_usd),
      paymentMethod: transaction.payment_method_type || "Wompi",
      wompiTransactionId: transaction.id,
    });
  }

  return {
    bookingId: booking.id,
    referenceCode: booking.reference_code,
    previousStatus: booking.status,
    newStatus: nextStatus,
    alreadyConfirmed: false,
  };
}

/**
 * Admin manual override to mark a PENDING_PAYMENT or PAYMENT_FAILED booking as CONFIRMED
 * (e.g. direct wire/bank transfer) and trigger confirmation + consultation unlock email.
 */
export async function confirmBookingManually(params: {
  bookingId: string;
  adminEmail: string;
  note?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const supabase = createAdminSupabaseClient();

  const { data: booking, error } = await supabase
    .from("bookings")
    .select("*")
    .eq("id", params.bookingId)
    .maybeSingle();

  if (error || !booking) {
    return { ok: false, error: "Booking not found." };
  }

  if (booking.status === "CONFIRMED") {
    return { ok: true };
  }

  const overrideTxId = `MANUAL-${booking.reference_code}-${Date.now()}`;
  const updatedNote = [
    booking.internal_notes,
    `[Manual Override by ${params.adminEmail} at ${new Date().toISOString()}]${
      params.note ? `: ${params.note}` : ""
    }`,
  ]
    .filter(Boolean)
    .join("\n");

  await supabase.from("payments").insert({
    booking_id: booking.id,
    provider: "manual_override",
    wompi_transaction_id: overrideTxId,
    wompi_reference: booking.reference_code,
    payment_method_type: "MANUAL_TRANSFER",
    amount_in_cents: Number(booking.deposit_amount_cop_cents),
    currency: "COP",
    status: "APPROVED",
    raw_webhook_payload: {
      manual_override_by: params.adminEmail,
      note: params.note || "",
    },
  });

  await supabase
    .from("bookings")
    .update({ status: "CONFIRMED", internal_notes: updatedNote })
    .eq("id", booking.id);

  const [{ data: pkg }, { data: artist }] = await Promise.all([
    supabase
      .from("packages")
      .select("name")
      .eq("id", booking.package_id)
      .maybeSingle(),
    booking.artist_id
      ? supabase
          .from("artists")
          .select("name")
          .eq("id", booking.artist_id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  await sendBookingConfirmedEmails({
    referenceCode: booking.reference_code,
    confirmationToken: booking.confirmation_token,
    clientName: booking.client_name,
    clientEmail: booking.client_email,
    clientPhone: booking.client_phone,
    clientLocation: booking.client_location,
    packageName: pkg?.name || "TravelTattoo Bogotá Package",
    artistName: artist?.name || "Studio Best Match Specialist",
    startDate: booking.start_date,
    depositUsd: Number(booking.deposit_amount_usd),
    depositCopCents: Number(booking.deposit_amount_cop_cents),
    balanceDueUsd: Number(booking.balance_due_usd),
    paymentMethod: "MANUAL_TRANSFER",
    wompiTransactionId: overrideTxId,
  });

  return { ok: true };
}
