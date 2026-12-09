"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CalendarCheck,
  Clock,
  Download,
  ExternalLink,
  Globe,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Video,
  XCircle,
} from "lucide-react";
import {
  formatCopFromCents,
  formatDateReadable,
  formatUsd,
} from "@/lib/utils";
import type { ConsultationSlot } from "@/types/database";

interface StatusPayload {
  booking: {
    id: string;
    reference_code: string;
    start_date: string;
    package_price_usd: number;
    addons_price_usd: number;
    total_price_usd: number;
    deposit_amount_usd: number;
    exchange_rate_cop: number;
    deposit_amount_cop_cents: number;
    balance_due_usd: number;
    client_name: string;
    client_email: string;
    client_phone: string;
    client_location: string;
    status: string;
  };
  package: {
    id: string;
    name: string;
    slug: string;
    nights: number;
    session_scope: string;
  } | null;
  artist: {
    id: string;
    name: string;
    role_title: string;
  } | null;
  addons: Array<{ id: string; name: string; price_usd: number }>;
  payment: {
    provider: string;
    wompi_transaction_id: string | null;
    payment_method_type: string;
    amount_in_cents: number;
    currency: string;
    status: string;
  } | null;
  consultation: {
    id: string;
    scheduled_start_utc: string;
    scheduled_end_utc: string;
    client_timezone: string;
    meeting_url: string;
    status: string;
  } | null;
}

interface ConfirmationClientProps {
  initialReference: string;
  initialToken: string;
  initialWompiId?: string;
}

export function ConfirmationClient({
  initialReference,
  initialToken,
  initialWompiId,
}: ConfirmationClientProps) {
  // Defensively handle if Wompi appended ?id= directly onto the token query param
  const parsedParams = useMemo(() => {
    let token = initialToken;
    let wompiId = initialWompiId;
    if (token.includes("?id=")) {
      const [cleanToken, txId] = token.split("?id=");
      token = cleanToken;
      if (!wompiId) wompiId = txId;
    }
    return { reference: initialReference, token, wompiId };
  }, [initialReference, initialToken, initialWompiId]);

  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<StatusPayload | null>(null);

  // Consultation Scheduler state
  const [clientTimezone, setClientTimezone] = useState("America/New_York");
  const [slots, setSlots] = useState<ConsultationSlot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedDayKey, setSelectedDayKey] = useState<string>("");
  const [selectedSlotUtc, setSelectedSlotUtc] = useState<string>("");
  const [scheduling, setScheduling] = useState(false);
  const [scheduleError, setScheduleError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (tz) setClientTimezone(tz);
    } catch {
      // keep default
    }
  }, []);

  const fetchStatus = useCallback(async (): Promise<StatusPayload | null> => {
    const qs = new URLSearchParams({
      reference: parsedParams.reference,
      token: parsedParams.token,
    });
    const res = await fetch(`/api/bookings/status?${qs.toString()}`, {
      cache: "no-store",
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error || "Unable to load booking.");
    }
    setData(json as StatusPayload);
    return json as StatusPayload;
  }, [parsedParams.reference, parsedParams.token]);

  const loadSlots = useCallback(async () => {
    setLoadingSlots(true);
    try {
      const qs = new URLSearchParams({
        reference: parsedParams.reference,
        token: parsedParams.token,
      });
      const res = await fetch(`/api/consultations/slots?${qs.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (res.ok && Array.isArray(json.slots)) {
        setSlots(json.slots as ConsultationSlot[]);
      }
    } catch {
      // ignore
    } finally {
      setLoadingSlots(false);
    }
  }, [parsedParams.reference, parsedParams.token]);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      if (!parsedParams.reference || !parsedParams.token) {
        setError("Missing booking reference or confirmation token.");
        setLoading(false);
        return;
      }

      try {
        let statusData = await fetchStatus();
        if (
          statusData &&
          statusData.booking.status === "PENDING_PAYMENT" &&
          parsedParams.wompiId
        ) {
          setVerifying(true);
          await fetch("/api/bookings/verify-wompi", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              reference: parsedParams.reference,
              token: parsedParams.token,
              transactionId: parsedParams.wompiId,
            }),
          });
          statusData = await fetchStatus();
          setVerifying(false);
        }

        if (
          !cancelled &&
          statusData &&
          (statusData.booking.status === "CONFIRMED" ||
            statusData.booking.status === "RESCHEDULED") &&
          !statusData.consultation
        ) {
          await loadSlots();
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Unable to load reservation."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    init();
    return () => {
      cancelled = true;
    };
  }, [fetchStatus, loadSlots, parsedParams]);

  // Group available UTC slots by the client's local calendar date
  const groupedSlots = useMemo(() => {
    const groups = new Map<
      string,
      Array<ConsultationSlot & { localTimeLabel: string; localDateLabel: string }>
    >();

    for (const slot of slots) {
      const dt = new Date(slot.startUtc);
      const localDayKey = new Intl.DateTimeFormat("en-CA", {
        timeZone: clientTimezone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(dt);

      const localDateLabel = new Intl.DateTimeFormat("en-US", {
        timeZone: clientTimezone,
        weekday: "short",
        month: "short",
        day: "numeric",
      }).format(dt);

      const localTimeLabel = new Intl.DateTimeFormat("en-US", {
        timeZone: clientTimezone,
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      }).format(dt);

      const arr = groups.get(localDayKey) || [];
      arr.push({ ...slot, localTimeLabel, localDateLabel });
      groups.set(localDayKey, arr);
    }

    return Array.from(groups.entries()).map(([dayKey, items]) => ({
      dayKey,
      label: items[0]?.localDateLabel || dayKey,
      items,
    }));
  }, [slots, clientTimezone]);

  useEffect(() => {
    if (groupedSlots.length > 0 && !selectedDayKey) {
      setSelectedDayKey(groupedSlots[0].dayKey);
    }
  }, [groupedSlots, selectedDayKey]);

  const activeDaySlots = useMemo(
    () =>
      groupedSlots.find((g) => g.dayKey === selectedDayKey)?.items || [],
    [groupedSlots, selectedDayKey]
  );

  const handleScheduleConsultation = async () => {
    if (!selectedSlotUtc) return;
    setScheduleError(null);
    setScheduling(true);

    try {
      const res = await fetch("/api/consultations/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reference: parsedParams.reference,
          token: parsedParams.token,
          slotStartUtc: selectedSlotUtc,
          clientTimezone,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        await loadSlots();
        throw new Error(json.error || "Unable to confirm consultation slot.");
      }

      await fetchStatus();
    } catch (err) {
      setScheduleError(
        err instanceof Error ? err.message : "Unable to schedule consultation."
      );
    } finally {
      setScheduling(false);
    }
  };

  if (loading || verifying) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col items-center justify-center px-4 py-24 text-center">
        <Loader2 className="h-9 w-9 animate-spin text-gold" />
        <p className="mt-4 font-serif text-2xl text-ivory">
          {verifying
            ? "Verifying your Wompi deposit transaction..."
            : "Loading your reservation status..."}
        </p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <AlertTriangle className="mx-auto h-10 w-10 text-amber-400" />
        <h1 className="mt-4 font-serif text-3xl text-ivory">
          Reservation Not Found
        </h1>
        <p className="mt-2 text-sm text-stone">
          {error || "Please verify your booking confirmation link."}
        </p>
        <Link
          href="/book"
          className="mt-6 inline-block rounded-lg bg-gold px-5 py-2.5 text-xs font-semibold text-obsidian"
        >
          Return to Booking
        </Link>
      </div>
    );
  }

  const { booking, package: pkg, artist, addons, payment, consultation } = data;
  const isConfirmed =
    booking.status === "CONFIRMED" ||
    booking.status === "RESCHEDULED" ||
    booking.status === "COMPLETED";
  const isFailed = booking.status === "PAYMENT_FAILED";

  const icsDownloadUrl = `/api/consultations/ics?reference=${encodeURIComponent(
    parsedParams.reference
  )}&token=${encodeURIComponent(parsedParams.token)}`;

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Status Banner */}
      {isConfirmed && (
        <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400">
                <ShieldCheck className="h-4 w-4" />
                25% Deposit Verified · Date Locked
              </div>
              <h1 className="mt-2 font-serif text-3xl font-semibold text-ivory sm:text-4xl">
                Welcome to Bogotá, {booking.client_name}
              </h1>
              <p className="mt-2 text-sm text-stone">
                Official Booking Reference:{" "}
                <strong className="font-mono text-gold">
                  {booking.reference_code}
                </strong>
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-obsidian/70 px-5 py-4 text-right">
              <p className="text-[11px] uppercase tracking-wider text-stone">
                Locked Tattoo Start Date
              </p>
              <p className="mt-1 font-serif text-xl font-semibold text-gold">
                {formatDateReadable(booking.start_date)}
              </p>
            </div>
          </div>
        </div>
      )}

      {isFailed && (
        <div className="rounded-2xl border border-red-500/40 bg-red-500/10 p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <XCircle className="mt-1 h-7 w-7 shrink-0 text-red-400" />
            <div>
              <h1 className="font-serif text-3xl font-semibold text-ivory">
                Deposit Payment Was Not Completed
              </h1>
              <p className="mt-2 text-sm text-stone">
                Your Wompi payment for reference{" "}
                <span className="font-mono text-ivory">
                  {booking.reference_code}
                </span>{" "}
                was declined, voided, or cancelled. No tattoo date has been
                locked yet.
              </p>
              <Link
                href={`/book${pkg ? `?package=${pkg.slug}` : ""}${
                  artist ? `&artist=${artist.id}` : ""
                }`}
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-gold px-5 py-2.5 text-xs font-semibold text-obsidian hover:bg-gold-light"
              >
                Try Payment Again
              </Link>
            </div>
          </div>
        </div>
      )}

      {booking.status === "PENDING_PAYMENT" && (
        <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
                Awaiting Wompi Confirmation
              </p>
              <h1 className="mt-2 font-serif text-3xl font-semibold text-ivory">
                Payment Verification Pending
              </h1>
              <p className="mt-2 text-sm text-stone">
                We are waiting for Wompi Colombia to finalize your deposit for{" "}
                <span className="font-mono text-ivory">
                  {booking.reference_code}
                </span>
                . Your Virtual Design Consultation will unlock as soon as the
                deposit is approved.
              </p>
            </div>
            <button
              type="button"
              onClick={async () => {
                setLoading(true);
                await fetchStatus();
                setLoading(false);
              }}
              className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-amber-400/50 bg-obsidian px-4 py-2.5 text-xs font-semibold text-ivory hover:border-gold"
            >
              <RefreshCw className="h-4 w-4" />
              Refresh Status
            </button>
          </div>
        </div>
      )}

      {/* Receipt & Booking Details */}
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-surface p-6">
          <h2 className="font-serif text-xl font-semibold text-ivory">
            Reservation & Itinerary Summary
          </h2>
          <dl className="mt-4 space-y-2.5 text-xs">
            <div className="flex justify-between">
              <dt className="text-stone">Package</dt>
              <dd className="font-semibold text-ivory">
                {pkg?.name} ({pkg?.nights} nights)
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-stone">Assigned Artist</dt>
              <dd className="font-semibold text-ivory">
                {artist?.name || "Studio Best Match Specialist"}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-stone">Tattoo Start Date</dt>
              <dd className="font-semibold text-gold">
                {formatDateReadable(booking.start_date)}
              </dd>
            </div>
            {addons.length > 0 && (
              <div className="flex justify-between">
                <dt className="text-stone">Pain Management</dt>
                <dd className="text-right text-ivory">
                  {addons.map((a) => a.name).join(", ")}
                </dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-stone">Collector</dt>
              <dd className="text-ivory">
                {booking.client_name} · {booking.client_location}
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-2xl border border-white/10 bg-surface p-6">
          <h2 className="font-serif text-xl font-semibold text-ivory">
            Payment Receipt
          </h2>
          <dl className="mt-4 space-y-2.5 text-xs">
            <div className="flex justify-between">
              <dt className="text-stone">Total Package Subtotal</dt>
              <dd className="font-mono text-ivory">
                {formatUsd(Number(booking.total_price_usd))} USD
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-stone">25% Deposit (USD)</dt>
              <dd className="font-mono font-semibold text-gold">
                {formatUsd(Number(booking.deposit_amount_usd))} USD
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-stone">COP Charged via Wompi</dt>
              <dd className="font-mono text-ivory">
                {formatCopFromCents(Number(booking.deposit_amount_cop_cents))} COP
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-stone">Locked Exchange Rate</dt>
              <dd className="font-mono text-stone">
                1 USD = {Number(booking.exchange_rate_cop).toLocaleString()} COP
              </dd>
            </div>
            {payment?.wompi_transaction_id && (
              <div className="flex justify-between">
                <dt className="text-stone">Transaction ID</dt>
                <dd className="font-mono text-ivory">
                  {payment.wompi_transaction_id}
                </dd>
              </div>
            )}
            <div className="flex justify-between border-t border-white/10 pt-2.5">
              <dt className="text-stone">Remaining 75% Due in Bogotá</dt>
              <dd className="font-mono font-semibold text-ivory">
                {formatUsd(Number(booking.balance_due_usd))} USD
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Payment-Gated Virtual Design Consultation Scheduler */}
      {isConfirmed && (
        <div className="mt-8 rounded-2xl border border-gold/40 bg-surface p-6 sm:p-8">
          {consultation ? (
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400">
                <CalendarCheck className="h-4 w-4" />
                Virtual Design Consultation Confirmed
              </div>
              <h2 className="mt-2 font-serif text-2xl font-semibold text-ivory">
                You Are Scheduled for Your Design Call
              </h2>

              <div className="mt-5 grid gap-4 rounded-xl border border-white/10 bg-obsidian p-5 sm:grid-cols-2">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-stone">
                    Your Local Time ({consultation.client_timezone})
                  </p>
                  <p className="mt-1 text-sm font-semibold text-ivory">
                    {new Intl.DateTimeFormat("en-US", {
                      timeZone: consultation.client_timezone,
                      dateStyle: "full",
                      timeStyle: "short",
                    }).format(new Date(consultation.scheduled_start_utc))}
                  </p>
                </div>

                <div>
                  <p className="text-[11px] uppercase tracking-wider text-stone">
                    Bogotá Studio Time (COT)
                  </p>
                  <p className="mt-1 text-sm font-semibold text-gold">
                    {new Intl.DateTimeFormat("en-US", {
                      timeZone: "America/Bogota",
                      dateStyle: "full",
                      timeStyle: "short",
                    }).format(new Date(consultation.scheduled_start_utc))}{" "}
                    COT
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <a
                  href={icsDownloadUrl}
                  className="inline-flex items-center gap-2 rounded-lg bg-gold px-5 py-3 text-xs font-semibold text-obsidian hover:bg-gold-light"
                >
                  <Download className="h-4 w-4" />
                  Download .ics Calendar Invite
                </a>
                <a
                  href={consultation.meeting_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-obsidian px-5 py-3 text-xs font-semibold text-ivory hover:border-gold"
                >
                  <Video className="h-4 w-4 text-gold" />
                  Video Meeting Link
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          ) : (
            <div>
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
                    Step 4 Unlocked · Self-Hosted Scheduler
                  </p>
                  <h2 className="mt-1 font-serif text-2xl font-semibold text-ivory">
                    Schedule Your Virtual Design Consultation
                  </h2>
                  <p className="mt-1 text-xs text-stone">
                    Select a 30-minute video call slot to finalize your artwork,
                    placement sizing, and Bogotá itinerary.
                  </p>
                </div>

                <div className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-obsidian px-3.5 py-2 text-xs text-ivory">
                  <Globe className="h-3.5 w-3.5 text-gold" />
                  <span>Timezone: {clientTimezone}</span>
                </div>
              </div>

              {scheduleError && (
                <div className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">
                  {scheduleError}
                </div>
              )}

              {loadingSlots ? (
                <div className="flex items-center justify-center py-12 text-xs text-stone">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin text-gold" />
                  Loading studio consultation availability...
                </div>
              ) : groupedSlots.length === 0 ? (
                <p className="mt-6 text-sm text-stone">
                  No consultation slots are currently open. Please contact our
                  concierge on WhatsApp and we will coordinate manually.
                </p>
              ) : (
                <div className="mt-6 grid gap-6 lg:grid-cols-12">
                  {/* Date Pills */}
                  <div className="lg:col-span-5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-stone">
                      1. Choose a Day ({clientTimezone})
                    </p>
                    <div className="mt-3 grid max-h-72 grid-cols-2 gap-2 overflow-y-auto pr-1">
                      {groupedSlots.map((group) => (
                        <button
                          key={group.dayKey}
                          type="button"
                          onClick={() => {
                            setSelectedDayKey(group.dayKey);
                            setSelectedSlotUtc("");
                          }}
                          className={`rounded-lg border px-3 py-2.5 text-left text-xs transition ${
                            selectedDayKey === group.dayKey
                              ? "border-gold bg-gold/15 text-gold font-semibold"
                              : "border-white/10 bg-obsidian text-ivory hover:border-white/25"
                          }`}
                        >
                          <div>{group.label}</div>
                          <div className="text-[10px] text-stone">
                            {group.items.length} slots open
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Time Slots */}
                  <div className="lg:col-span-7">
                    <p className="text-xs font-semibold uppercase tracking-wider text-stone">
                      2. Choose a Time Slot
                    </p>
                    <div className="mt-3 grid max-h-72 grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
                      {activeDaySlots.map((slot) => {
                        const active = selectedSlotUtc === slot.startUtc;
                        return (
                          <button
                            key={slot.startUtc}
                            type="button"
                            onClick={() => setSelectedSlotUtc(slot.startUtc)}
                            className={`rounded-lg border px-3 py-2.5 text-left text-xs transition ${
                              active
                                ? "border-gold bg-gold text-obsidian font-semibold"
                                : "border-white/10 bg-obsidian text-ivory hover:border-gold/50"
                            }`}
                          >
                            <div className="flex items-center gap-1.5">
                              <Clock className="h-3 w-3 shrink-0" />
                              <span>{slot.localTimeLabel}</span>
                            </div>
                            <div
                              className={`mt-0.5 text-[10px] ${
                                active ? "text-obsidian/80" : "text-stone"
                              }`}
                            >
                              {slot.cotTimeLabel}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-6 flex justify-end border-t border-white/10 pt-5">
                <button
                  type="button"
                  disabled={!selectedSlotUtc || scheduling}
                  onClick={handleScheduleConsultation}
                  className="inline-flex items-center gap-2 rounded-lg bg-gold px-6 py-3 text-xs font-semibold text-obsidian transition hover:bg-gold-light disabled:opacity-50"
                >
                  {scheduling ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Confirming Consultation...
                    </>
                  ) : (
                    <>
                      <CalendarCheck className="h-4 w-4" />
                      Confirm Virtual Consultation & Send .ics Invite
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
