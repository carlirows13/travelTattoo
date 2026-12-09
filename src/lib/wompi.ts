import crypto from "node:crypto";

export interface WompiIntegrityInput {
  reference: string;
  amountInCents: number;
  currency?: string;
  integritySecret: string;
  expirationTime?: string;
}

/**
 * Generates Wompi integrity SHA-256 hex digest:
 * `${reference}${amountInCents}COP${integritySecret}`
 * or `${reference}${amountInCents}COP${expirationTime}${integritySecret}`
 */
export function computeWompiIntegritySignature({
  reference,
  amountInCents,
  currency = "COP",
  integritySecret,
  expirationTime,
}: WompiIntegrityInput): string {
  const payload = expirationTime
    ? `${reference}${amountInCents}${currency}${expirationTime}${integritySecret}`
    : `${reference}${amountInCents}${currency}${integritySecret}`;

  return crypto.createHash("sha256").update(payload, "utf8").digest("hex");
}

function getNestedProperty(obj: unknown, path: string): unknown {
  if (!obj || typeof obj !== "object") {
    return undefined;
  }

  return path.split(".").reduce<unknown>((acc, key) => {
    if (acc && typeof acc === "object" && key in (acc as Record<string, unknown>)) {
      return (acc as Record<string, unknown>)[key];
    }
    return undefined;
  }, obj);
}

export interface WompiWebhookPayload {
  event?: string;
  data?: Record<string, unknown>;
  signature?: {
    properties?: string[];
    checksum?: string;
  };
  timestamp?: number | string;
  sent_at?: string;
}

/**
 * Dynamically validates Wompi webhook authenticity by extracting each path
 * listed in `body.signature.properties` from `body.data` in exact array order,
 * concatenating values with no separator, appending `body.timestamp` and
 * `WOMPI_EVENTS_SECRET`, hashing with SHA-256, and comparing case-insensitively
 * against `x-event-checksum` (and `body.signature.checksum` if present).
 */
export function verifyWompiWebhookSignature(params: {
  body: WompiWebhookPayload;
  headerChecksum: string | null | undefined;
  eventsSecret: string;
}): boolean {
  const { body, headerChecksum, eventsSecret } = params;
  if (!eventsSecret || !body?.data || !body?.signature?.properties) {
    return false;
  }

  const properties = body.signature.properties;
  if (!Array.isArray(properties) || properties.length === 0) {
    return false;
  }

  if (body.timestamp === undefined || body.timestamp === null) {
    return false;
  }

  let concatenated = "";
  for (const propPath of properties) {
    const val = getNestedProperty(body.data, propPath);
    if (val === undefined || val === null) {
      return false;
    }
    concatenated += String(val);
  }

  concatenated += `${String(body.timestamp)}${eventsSecret}`;
  const expectedHex = crypto
    .createHash("sha256")
    .update(concatenated, "utf8")
    .digest("hex")
    .toLowerCase();

  const candidateHeader = (headerChecksum ?? "").trim().toLowerCase();
  if (!candidateHeader || candidateHeader.length !== expectedHex.length) {
    return false;
  }

  const headerValid = crypto.timingSafeEqual(
    Buffer.from(expectedHex, "utf8"),
    Buffer.from(candidateHeader, "utf8")
  );

  if (!headerValid) {
    return false;
  }

  if (body.signature.checksum) {
    const bodyChecksum = body.signature.checksum.trim().toLowerCase();
    if (bodyChecksum.length !== expectedHex.length) {
      return false;
    }
    return crypto.timingSafeEqual(
      Buffer.from(expectedHex, "utf8"),
      Buffer.from(bodyChecksum, "utf8")
    );
  }

  return true;
}

export interface BookingPricingResult {
  packagePriceUsd: number;
  addonsPriceUsd: number;
  totalPriceUsd: number;
  depositPercentage: number;
  depositAmountUsd: number;
  balanceDueUsd: number;
  exchangeRateCop: number;
  depositAmountCop: number;
  depositAmountCopCents: number;
}

export function calculateBookingPricing(params: {
  packagePriceUsd: number;
  addonsPriceUsd: number;
  depositPercentage: number;
  exchangeRateCop: number;
}): BookingPricingResult {
  const packagePriceUsd = roundTwo(params.packagePriceUsd);
  const addonsPriceUsd = roundTwo(params.addonsPriceUsd);
  const totalPriceUsd = roundTwo(packagePriceUsd + addonsPriceUsd);
  const depositPercentage = params.depositPercentage;
  const depositAmountUsd = roundTwo((totalPriceUsd * depositPercentage) / 100);
  const balanceDueUsd = roundTwo(totalPriceUsd - depositAmountUsd);
  const exchangeRateCop = params.exchangeRateCop;
  const depositAmountCop = Math.round(depositAmountUsd * exchangeRateCop);
  const depositAmountCopCents = depositAmountCop * 100;

  return {
    packagePriceUsd,
    addonsPriceUsd,
    totalPriceUsd,
    depositPercentage,
    depositAmountUsd,
    balanceDueUsd,
    exchangeRateCop,
    depositAmountCop,
    depositAmountCopCents,
  };
}

function roundTwo(value: number): number {
  return Math.round(value * 100) / 100;
}

export function generateBookingReference(): string {
  const year = new Date().getUTCFullYear();
  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `TT-${year}-${suffix}`;
}

export function generateConfirmationToken(): string {
  return crypto.randomBytes(24).toString("hex");
}

export interface ParsedWompiPhone {
  phoneNumberPrefix: string;
  phoneNumber: string;
}

/**
 * Splits a phone string into Wompi's required pair (`phoneNumberPrefix` + `phoneNumber`).
 * Wompi WidgetCheckout requires both fields whenever phone data is supplied.
 */
export function parseWompiPhone(rawPhone: string): ParsedWompiPhone | null {
  const trimmed = rawPhone.trim();
  if (!trimmed) return null;

  const hasPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 15) {
    return null;
  }

  let prefix = "";
  let subscriber = "";

  if (hasPlus) {
    if (digits.startsWith("1") && digits.length >= 8) {
      prefix = "+1";
      subscriber = digits.slice(1);
    } else if (digits.length >= 9) {
      prefix = `+${digits.slice(0, 2)}`;
      subscriber = digits.slice(2);
    } else {
      return null;
    }
  } else if (digits.length === 10) {
    // US / Canada 10-digit default
    prefix = "+1";
    subscriber = digits;
  } else if (digits.length === 11 && digits.startsWith("1")) {
    prefix = "+1";
    subscriber = digits.slice(1);
  } else if (digits.length === 12 && digits.startsWith("57")) {
    prefix = "+57";
    subscriber = digits.slice(2);
  } else {
    return null;
  }

  if (!/^\+\d{1,3}$/.test(prefix) || !/^\d{7,15}$/.test(subscriber)) {
    return null;
  }

  return {
    phoneNumberPrefix: prefix,
    phoneNumber: subscriber,
  };
}

export interface WompiTransactionResponse {
  id: string;
  reference: string;
  amount_in_cents: number;
  currency: string;
  status: string;
  payment_method_type?: string;
  status_message?: string;
  customer_email?: string;
  finalized_at?: string;
}

export async function fetchWompiTransaction(
  transactionId: string
): Promise<WompiTransactionResponse> {
  const baseUrl =
    process.env.WOMPI_API_BASE_URL?.replace(/\/$/, "") ||
    "https://sandbox.wompi.co/v1";
  const privateKey = process.env.WOMPI_PRIVATE_KEY;

  if (!privateKey) {
    throw new Error("Missing WOMPI_PRIVATE_KEY environment variable.");
  }

  const res = await fetch(`${baseUrl}/transactions/${encodeURIComponent(transactionId)}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${privateKey}`,
      Accept: "application/json",
    },
    cache: "no-store",
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Wompi API error (${res.status}): ${errText}`);
  }

  const json = (await res.json()) as { data?: WompiTransactionResponse };
  if (!json.data) {
    throw new Error("Invalid Wompi transaction response payload.");
  }

  return json.data;
}

export async function verifyWompiMerchantKey(
  publicKey: string
): Promise<{ valid: boolean; reason?: string }> {
  const baseUrl =
    process.env.WOMPI_API_BASE_URL?.replace(/\/$/, "") ||
    "https://sandbox.wompi.co/v1";

  try {
    const res = await fetch(
      `${baseUrl}/merchants/${encodeURIComponent(publicKey)}`,
      {
        method: "GET",
        headers: { Accept: "application/json" },
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      }
    );

    if (res.ok) {
      return { valid: true };
    }

    if (res.status === 401 || res.status === 404 || res.status === 422) {
      const payload = (await res.json().catch(() => ({}))) as {
        error?: { type?: string; reason?: string };
      };
      const reason =
        payload.error?.reason ||
        payload.error?.type ||
        `HTTP ${res.status} from Wompi`;
      return { valid: false, reason };
    }

    return { valid: true };
  } catch (err) {
    console.warn("[Wompi] Merchant pre-flight check skipped due to network:", err);
    return { valid: true };
  }
}

/**
 * Wompi's CloudFront WAF returns HTTP 403 when `redirect-url` points to
 * `localhost` or `127.0.0.1`. Omit `redirectUrl` for local hosts and rely on
 * the JS `checkout.open(callback)` redirect in local development.
 */
export function isPublicRedirectUrl(urlString: string): boolean {
  try {
    const parsed = new URL(urlString);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "0.0.0.0" ||
      host === "[::1]" ||
      host === "::1" ||
      host.endsWith(".local")
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}
