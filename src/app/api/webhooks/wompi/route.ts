import { NextRequest, NextResponse } from "next/server";
import {
  verifyWompiWebhookSignature,
  type WompiTransactionResponse,
  type WompiWebhookPayload,
} from "@/lib/wompi";
import { processWompiTransactionUpdate } from "@/lib/bookings-service";

export async function POST(request: NextRequest) {
  try {
    const eventsSecret = process.env.WOMPI_EVENTS_SECRET;
    if (!eventsSecret) {
      console.error("[Wompi Webhook] Missing WOMPI_EVENTS_SECRET");
      return NextResponse.json(
        { error: "Webhook secret not configured." },
        { status: 500 }
      );
    }

    const body = (await request.json()) as WompiWebhookPayload;
    const headerChecksum = request.headers.get("x-event-checksum");

    const isValid = verifyWompiWebhookSignature({
      body,
      headerChecksum,
      eventsSecret,
    });

    if (!isValid) {
      return NextResponse.json(
        { error: "Invalid Wompi event signature." },
        { status: 401 }
      );
    }

    if (body.event === "transaction.updated") {
      const tx = body.data?.transaction as WompiTransactionResponse | undefined;
      if (tx?.id && tx?.reference) {
        await processWompiTransactionUpdate({
          transaction: tx,
          rawPayload: body as unknown as Record<string, unknown>,
        });
      }
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("[POST /api/webhooks/wompi]", err);
    return NextResponse.json(
      { error: "Webhook processing error." },
      { status: 500 }
    );
  }
}
