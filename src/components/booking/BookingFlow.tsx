"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Loader2,
  MessageCircle,
  Plane,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { calculateBookingPricing } from "@/lib/wompi-client-math";
import { formatDateReadable, formatUsd } from "@/lib/utils";
import { PAIN_MANAGEMENT_MEDICAL_NOTICE } from "@/lib/constants";
import { PolicyModal } from "@/components/home/PolicyModal";
import type {
  Addon,
  Artist,
  AvailabilityDay,
  Package,
  StudioSettings,
} from "@/types/database";

declare global {
  interface Window {
    WidgetCheckout?: new (config: {
      currency: string;
      amountInCents: number;
      reference: string;
      publicKey: string;
      signature: { integrity: string };
      redirectUrl?: string;
      customerData?: {
        email?: string;
        fullName?: string;
        phoneNumber?: string;
        phoneNumberPrefix?: string;
      };
    }) => {
      open: (
        callback: (result: {
          transaction?: {
            id?: string;
            status?: string;
            reference?: string;
          };
        }) => void
      ) => void;
    };
  }
}

interface BookingFlowProps {
  packages: Package[];
  artists: Artist[];
  addons: Addon[];
  settings: StudioSettings;
  initialPackageSlug?: string;
  initialArtistId?: string;
  initialAssessmentId?: string;
}

function getInitialMonth(): string {
  const now = new Date();
  const future = new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000);
  const y = future.getUTCFullYear();
  const m = String(future.getUTCMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

function shiftMonth(monthIso: string, delta: number): string {
  const [y, m] = monthIso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(
    2,
    "0"
  )}`;
}

function formatMonthTitle(monthIso: string): string {
  const [y, m] = monthIso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, 15));
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    month: "long",
    year: "numeric",
  }).format(dt);
}

export function BookingFlow({
  packages,
  artists,
  addons,
  settings,
  initialPackageSlug,
  initialArtistId,
  initialAssessmentId,
}: BookingFlowProps) {
  const router = useRouter();

  const defaultPkg =
    packages.find((p) => p.slug === initialPackageSlug) ||
    packages.find((p) => p.is_featured) ||
    packages[0];

  const [selectedPackageId, setSelectedPackageId] = useState<string>(
    defaultPkg?.id || ""
  );
  const [selectedArtistId, setSelectedArtistId] = useState<string | null>(
    initialArtistId && artists.some((a) => a.id === initialArtistId)
      ? initialArtistId
      : null
  );
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);

  const [month, setMonth] = useState<string>(getInitialMonth);
  const [days, setDays] = useState<AvailabilityDay[]>([]);
  const [loadingCalendar, setLoadingCalendar] = useState<boolean>(true);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [unavailableAlert, setUnavailableAlert] =
    useState<AvailabilityDay | null>(null);

  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [clientLocation, setClientLocation] = useState("");
  const [policyAccepted, setPolicyAccepted] = useState(false);
  const [policyModalOpen, setPolicyModalOpen] = useState(false);

  const [checkingOut, setCheckingOut] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [widgetReady, setWidgetReady] = useState(false);

  // Load Wompi Checkout Widget script dynamically
  useEffect(() => {
    if (window.WidgetCheckout) {
      setWidgetReady(true);
      return;
    }

    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.wompi.co/widget.js"]'
    );
    if (existing) {
      existing.addEventListener("load", () => setWidgetReady(true));
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.wompi.co/widget.js";
    script.async = true;
    script.onload = () => setWidgetReady(true);
    document.body.appendChild(script);
  }, []);

  const loadMonthAvailability = useCallback(async () => {
    setLoadingCalendar(true);
    try {
      const qs = new URLSearchParams({ month });
      if (selectedArtistId) qs.set("artistId", selectedArtistId);
      const res = await fetch(`/api/availability?${qs.toString()}`);
      const data = await res.json();
      if (res.ok && Array.isArray(data.days)) {
        setDays(data.days);
      }
    } catch {
      // ignore transient network errors
    } finally {
      setLoadingCalendar(false);
    }
  }, [month, selectedArtistId]);

  useEffect(() => {
    loadMonthAvailability();
  }, [loadMonthAvailability]);

  const selectedPackage = useMemo(
    () => packages.find((p) => p.id === selectedPackageId) || packages[0],
    [packages, selectedPackageId]
  );

  const selectedArtist = useMemo(
    () => artists.find((a) => a.id === selectedArtistId) || null,
    [artists, selectedArtistId]
  );

  const selectedAddons = useMemo(
    () => addons.filter((a) => selectedAddonIds.includes(a.id)),
    [addons, selectedAddonIds]
  );

  const pricing = useMemo(() => {
    const pkgPrice = Number(selectedPackage?.price_usd || 0);
    const addonsPrice = selectedAddons.reduce(
      (sum, a) => sum + Number(a.price_usd),
      0
    );
    return calculateBookingPricing({
      packagePriceUsd: pkgPrice,
      addonsPriceUsd: addonsPrice,
      depositPercentage: settings.deposit_percentage,
      exchangeRateCop: settings.usd_to_cop_rate,
    });
  }, [selectedPackage, selectedAddons, settings]);

  const toggleAddon = (id: string) => {
    setSelectedAddonIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Calendar grid leading empty cells
  const leadingEmptyDays = useMemo(() => {
    const [y, m] = month.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  }, [month]);

  const handleDayClick = (day: AvailabilityDay) => {
    if (day.available) {
      setSelectedDate(day.date);
      setUnavailableAlert(null);
      setCheckoutError(null);
    } else {
      setSelectedDate(null);
      setUnavailableAlert(day);
    }
  };

  const handleWompiCheckout = async () => {
    setCheckoutError(null);

    if (!selectedPackage) {
      setCheckoutError("Please select a package.");
      return;
    }
    if (!selectedDate) {
      setCheckoutError("Please select an available Tattoo Start Date first.");
      return;
    }
    if (
      !clientName.trim() ||
      !clientEmail.trim() ||
      !clientPhone.trim() ||
      !clientLocation.trim()
    ) {
      setCheckoutError("Please fill out all client contact fields.");
      return;
    }
    if (!policyAccepted) {
      setCheckoutError(
        "You must read and accept the Deposit, Cancellation & Travel Agreement before paying."
      );
      return;
    }

    setCheckingOut(true);
    try {
      const res = await fetch("/api/checkout/wompi-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packageId: selectedPackage.id,
          artistId: selectedArtistId,
          assessmentId: initialAssessmentId || null,
          startDate: selectedDate,
          addonIds: selectedAddonIds,
          clientName: clientName.trim(),
          clientEmail: clientEmail.trim(),
          clientPhone: clientPhone.trim(),
          clientLocation: clientLocation.trim(),
          policyAccepted: true,
        }),
      });

      const session = await res.json();
      if (!res.ok) {
        throw new Error(session.error || "Unable to start Wompi checkout.");
      }

      if (!window.WidgetCheckout) {
        throw new Error(
          "Wompi checkout widget is still loading. Please try again in a moment."
        );
      }

      const checkout = new window.WidgetCheckout({
        currency: session.currency,
        amountInCents: session.amountInCents,
        reference: session.reference,
        publicKey: session.publicKey,
        signature: {
          integrity: session.integritySignature,
        },
        ...(typeof session.redirectUrl === "string" && session.redirectUrl
          ? { redirectUrl: session.redirectUrl }
          : {}),
        customerData: session.customerData,
      });

      checkout.open((result) => {
        const txId = result?.transaction?.id;
        const nextUrl = new URL(
          "/booking/confirmation",
          window.location.origin
        );
        nextUrl.searchParams.set("reference", session.reference);
        nextUrl.searchParams.set("token", session.confirmationToken);
        if (txId) {
          nextUrl.searchParams.set("id", txId);
        }
        router.push(nextUrl.pathname + nextUrl.search);
      });
    } catch (err) {
      console.error("[Wompi Checkout Init]", err);
      let message = "Checkout failed to initialize.";
      if (err instanceof Error && err.message) {
        message = err.message;
      } else if (typeof err === "string" && err.trim()) {
        message = err;
      } else if (err && typeof err === "object") {
        const record = err as Record<string, unknown>;
        if (typeof record.message === "string") {
          message = record.message;
        } else {
          try {
            message = JSON.stringify(err);
          } catch {
            // keep default message
          }
        }
      }
      setCheckoutError(message);
    } finally {
      setCheckingOut(false);
    }
  };

  const whatsappNumber = (
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "573001234567"
  ).replace(/[^\d]/g, "");

  const whatsappPrefill = encodeURIComponent(
    `Hi TravelTattoo Bogotá! I checked availability for ${
      unavailableAlert?.date || "upcoming dates"
    }${
      selectedArtist ? ` with ${selectedArtist.name}` : ""
    } and would love to see which resident specialists are open.`
  );

  const hasIvAddonSelected = selectedAddons.some((a) =>
    a.slug.includes("pain-pump") || a.name.toLowerCase().includes("iv")
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-gold">
          Live Availability & 25% Deposit Checkout
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-ivory sm:text-5xl">
          Lock Your Bogotá Tattoo Start Date
        </h1>
        <p className="mt-3 text-sm text-stone sm:text-base">
          You are locking your tattooer&apos;s start date. We build your hotel
          stay and Bogotá itinerary around this date. Virtual design
          consultations unlock immediately after your 25% deposit is verified by
          Wompi.
        </p>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-12">
        {/* Left Column: Config + Calendar + Client Info */}
        <div className="space-y-8 lg:col-span-8">
          {/* Step 1: Package, Artist, Add-ons */}
          <div className="rounded-2xl border border-white/10 bg-surface p-6 sm:p-7">
            <h2 className="font-serif text-2xl font-semibold text-ivory">
              1. Configure Your Session & Package
            </h2>

            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              {packages.map((pkg) => {
                const active = pkg.id === selectedPackage?.id;
                return (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => setSelectedPackageId(pkg.id)}
                    className={`rounded-xl border p-4 text-left transition ${
                      active
                        ? "border-gold bg-gold/10"
                        : "border-white/10 bg-obsidian hover:border-white/25"
                    }`}
                  >
                    <p className="font-mono text-[11px] text-gold">
                      {pkg.nights} Nights
                    </p>
                    <p className="mt-1 font-serif text-lg font-semibold text-ivory">
                      {pkg.name}
                    </p>
                    <p className="mt-2 font-mono text-sm font-semibold text-ivory">
                      {formatUsd(Number(pkg.price_usd))} USD
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="mt-6">
              <label className="block text-xs font-semibold uppercase tracking-wider text-ivory">
                Preferred Resident Artist
              </label>
              <select
                value={selectedArtistId || ""}
                onChange={(e) => {
                  setSelectedArtistId(e.target.value || null);
                  setSelectedDate(null);
                  setUnavailableAlert(null);
                }}
                className="mt-2 w-full rounded-lg border border-white/15 bg-obsidian px-4 py-3 text-sm text-ivory focus:border-gold focus:outline-none"
              >
                <option value="">
                  Studio Best Match (Any Available Resident Specialist)
                </option>
                {artists.map((artist) => (
                  <option key={artist.id} value={artist.id}>
                    {artist.name} — {artist.styles.slice(0, 2).join(", ")}
                  </option>
                ))}
              </select>
            </div>

            {/* Pain Management Add-ons */}
            <div className="mt-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-ivory">
                Optional Pain Management Add-Ons
              </p>
              <div className="mt-3 space-y-3">
                {addons.map((addon) => {
                  const checked = selectedAddonIds.includes(addon.id);
                  return (
                    <label
                      key={addon.id}
                      className={`flex cursor-pointer items-start justify-between gap-4 rounded-xl border p-4 transition ${
                        checked
                          ? "border-gold bg-gold/10"
                          : "border-white/10 bg-obsidian hover:border-white/25"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleAddon(addon.id)}
                          className="mt-1 accent-[#C8A25A]"
                        />
                        <div>
                          <p className="text-sm font-semibold text-ivory">
                            {addon.name}
                          </p>
                          <p className="mt-1 text-xs text-stone">
                            {addon.description}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 font-mono text-sm font-semibold text-gold">
                        +{formatUsd(Number(addon.price_usd))}
                      </span>
                    </label>
                  );
                })}
              </div>

              {hasIvAddonSelected && (
                <div className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-100">
                  {PAIN_MANAGEMENT_MEDICAL_NOTICE}
                </div>
              )}
            </div>
          </div>

          {/* Step 2: Public Tattoo Start-Date Availability Calendar */}
          <div className="rounded-2xl border border-white/10 bg-surface p-6 sm:p-7">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-serif text-2xl font-semibold text-ivory">
                  2. Select Your Tattoo Start Date
                </h2>
                <p className="mt-1 text-xs text-stone">
                  Studio open 7 days/week · Minimum {settings.min_lead_days}-day
                  advance notice enforced
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMonth((m) => shiftMonth(m, -1))}
                  aria-label="Previous month"
                  className="rounded-lg border border-white/15 bg-obsidian p-2 text-ivory hover:border-gold"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="min-w-[140px] text-center font-serif text-lg font-medium text-ivory">
                  {formatMonthTitle(month)}
                </span>
                <button
                  type="button"
                  onClick={() => setMonth((m) => shiftMonth(m, 1))}
                  aria-label="Next month"
                  className="rounded-lg border border-white/15 bg-obsidian p-2 text-ivory hover:border-gold"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-7 gap-2 text-center text-[11px] font-semibold uppercase tracking-wider text-stone">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>

            {loadingCalendar ? (
              <div className="flex items-center justify-center py-16 text-xs text-stone">
                <Loader2 className="mr-2 h-4 w-4 animate-spin text-gold" />
                Checking live studio availability...
              </div>
            ) : (
              <div className="mt-2 grid grid-cols-7 gap-2">
                {Array.from({ length: leadingEmptyDays }).map((_, idx) => (
                  <div key={`empty-${idx}`} />
                ))}

                {days.map((day) => {
                  const dayNum = Number(day.date.split("-")[2]);
                  const isSelected = selectedDate === day.date;

                  return (
                    <button
                      key={day.date}
                      type="button"
                      onClick={() => handleDayClick(day)}
                      className={`flex h-12 flex-col items-center justify-center rounded-xl border text-xs font-medium transition sm:h-14 ${
                        isSelected
                          ? "border-gold bg-gold text-obsidian font-bold shadow-lg"
                          : day.available
                            ? "border-white/15 bg-obsidian text-ivory hover:border-gold/70"
                            : "border-white/5 bg-obsidian/40 text-stone/45 hover:border-amber-500/40"
                      }`}
                    >
                      <span>{dayNum}</span>
                      {!day.available && day.status !== "lead_time" && (
                        <span className="mt-0.5 text-[9px] uppercase text-amber-400/75">
                          Full
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="mt-4 flex flex-wrap gap-4 text-[11px] text-stone">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm border border-white/20 bg-obsidian" />
                Available
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-gold" />
                Selected Start Date
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-obsidian/40 border border-white/5" />
                Unavailable / Lead Time
              </span>
            </div>

            {selectedDate && (
              <div className="mt-5 rounded-xl border border-gold/40 bg-gold/10 p-4 text-xs text-ivory">
                <div className="flex items-center gap-2 font-semibold text-gold">
                  <CalendarIcon className="h-4 w-4" />
                  Selected Tattoo Start Date: {formatDateReadable(selectedDate)}
                </div>
                <p className="mt-1 text-stone">
                  You are locking your tattooer&apos;s start date. We build your{" "}
                  {selectedPackage?.nights}-night boutique hotel stay and
                  Bogotá itinerary around this date.
                </p>
              </div>
            )}

            {/* Unavailable Date Fallback Alert */}
            {unavailableAlert && (
              <div className="mt-5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-5">
                <div className="flex items-start gap-3">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                  <div>
                    <p className="text-sm font-semibold text-amber-200">
                      {unavailableAlert.date} —{" "}
                      {unavailableAlert.reason || "Date Unavailable"}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-amber-100/90">
                      This date is currently booked for this artist—but we have{" "}
                      <strong>
                        {Math.max(unavailableAlert.alternativeArtistsCount, 9)}+
                        equally talented resident specialists
                      </strong>{" "}
                      who may be open.
                    </p>

                    <div className="mt-4 flex flex-wrap gap-3">
                      <a
                        href={`https://wa.me/${whatsappNumber}?text=${whatsappPrefill}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        Message Studio on WhatsApp
                      </a>
                      <Link
                        href={`/?date=${unavailableAlert.date}${
                          selectedArtistId ? `&artist=${selectedArtistId}` : ""
                        }#contact`}
                        className="inline-flex items-center gap-2 rounded-lg border border-amber-300/40 bg-obsidian px-4 py-2 text-xs font-semibold text-ivory hover:border-gold"
                      >
                        Send Quick Availability Inquiry
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Step 3: Client Details & Studio-Protective Deposit Agreement */}
          <div className="rounded-2xl border border-white/10 bg-surface p-6 sm:p-7">
            <h2 className="font-serif text-2xl font-semibold text-ivory">
              3. Collector Details & Deposit Agreement
            </h2>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-ivory">
                  Full Name *
                </label>
                <input
                  type="text"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Morgan Vance"
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-obsidian px-4 py-2.5 text-sm text-ivory focus:border-gold focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ivory">
                  Email Address *
                </label>
                <input
                  type="email"
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  placeholder="morgan@example.com"
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-obsidian px-4 py-2.5 text-sm text-ivory focus:border-gold focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ivory">
                  Phone / WhatsApp *
                </label>
                <input
                  type="tel"
                  value={clientPhone}
                  onChange={(e) => setClientPhone(e.target.value)}
                  placeholder="+1 (305) 555-0192"
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-obsidian px-4 py-2.5 text-sm text-ivory focus:border-gold focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ivory">
                  City & Country *
                </label>
                <input
                  type="text"
                  value={clientLocation}
                  onChange={(e) => setClientLocation(e.target.value)}
                  placeholder="Miami, USA"
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-obsidian px-4 py-2.5 text-sm text-ivory focus:border-gold focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-6 rounded-xl border border-white/15 bg-obsidian/80 p-4">
              <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-stone">
                <input
                  type="checkbox"
                  checked={policyAccepted}
                  onChange={(e) => setPolicyAccepted(e.target.checked)}
                  className="mt-1 accent-[#C8A25A]"
                />
                <span>
                  I have read and agree to the{" "}
                  <button
                    type="button"
                    onClick={() => setPolicyModalOpen(true)}
                    className="font-semibold text-gold underline underline-offset-2 hover:text-gold-light"
                  >
                    Deposit, Cancellation & Travel Agreement
                  </button>
                  : I understand the <strong>25% deposit is non-refundable</strong>,
                  one-time rescheduling requires <strong>21 days notice</strong>,
                  remaining 75% is due upon studio arrival in Bogotá, and{" "}
                  <strong>round-trip airfare is excluded</strong>.
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* Right Column: Transparent USD -> COP Summary & Wompi Checkout */}
        <div className="lg:col-span-4">
          <div className="sticky top-24 rounded-2xl border border-gold/40 bg-surface p-6 shadow-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold">
              Transparent Reservation Summary
            </p>
            <h3 className="mt-1 font-serif text-2xl font-semibold text-ivory">
              {selectedPackage?.name || "Select Package"}
            </h3>
            <p className="mt-1 text-xs text-stone">
              Artist:{" "}
              <strong className="text-ivory">
                {selectedArtist?.name || "Studio Best Match"}
              </strong>
            </p>
            <p className="mt-1 text-xs text-stone">
              Start Date:{" "}
              <strong className="text-ivory">
                {selectedDate ? formatDateReadable(selectedDate) : "Not selected"}
              </strong>
            </p>

            <div className="mt-5 space-y-2.5 border-y border-white/10 py-4 text-xs">
              <div className="flex justify-between text-stone">
                <span>Package Price (USD)</span>
                <span className="font-mono text-ivory">
                  {formatUsd(pricing.packagePriceUsd)}
                </span>
              </div>
              {pricing.addonsPriceUsd > 0 && (
                <div className="flex justify-between text-stone">
                  <span>Pain Management Add-On(s)</span>
                  <span className="font-mono text-ivory">
                    +{formatUsd(pricing.addonsPriceUsd)}
                  </span>
                </div>
              )}
              <div className="flex justify-between border-t border-white/10 pt-2.5 text-sm font-semibold text-ivory">
                <span>Total Package Subtotal (USD)</span>
                <span className="font-mono">
                  {formatUsd(pricing.totalPriceUsd)}
                </span>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-gold/30 bg-obsidian p-4">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-semibold text-gold">
                  {settings.deposit_percentage}% Deposit Due Now (USD)
                </span>
                <span className="font-mono text-xl font-bold text-gold">
                  {formatUsd(pricing.depositAmountUsd)}
                </span>
              </div>

              <div className="mt-3 border-t border-white/10 pt-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs text-stone">
                    Exact Wompi Charge (COP)
                  </span>
                  <span className="font-mono text-base font-semibold text-ivory">
                    ${pricing.depositAmountCop.toLocaleString("es-CO")} COP
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-stone">
                  Calculated at locked studio rate: 1 USD ={" "}
                  {settings.usd_to_cop_rate.toLocaleString("en-US")} COP. Wompi
                  Colombia processes transactions in COP; your card issuer
                  handles USD/CAD conversion automatically.
                </p>
              </div>
            </div>

            <div className="mt-4 flex justify-between text-xs text-stone">
              <span>Remaining 75% Due in Bogotá:</span>
              <span className="font-mono font-semibold text-ivory">
                {formatUsd(pricing.balanceDueUsd)} USD
              </span>
            </div>

            <div className="mt-4 flex items-start gap-2 rounded-lg border border-white/10 bg-obsidian/70 p-3 text-[11px] text-stone">
              <Plane className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" />
              <span>
                Round-trip airfare / flight tickets are NOT included in any
                package.
              </span>
            </div>

            {checkoutError && (
              <div className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">
                {checkoutError}
              </div>
            )}

            <button
              type="button"
              onClick={handleWompiCheckout}
              disabled={checkingOut || !widgetReady}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gold px-5 py-3.5 text-sm font-semibold text-obsidian transition hover:bg-gold-light disabled:opacity-50"
            >
              {checkingOut ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Preparing Wompi Checkout...
                </>
              ) : (
                <>
                  <CreditCard className="h-4 w-4" />
                  Pay {settings.deposit_percentage}% Deposit with Wompi
                </>
              )}
            </button>

            <div className="mt-4 flex items-center justify-center gap-2 text-[11px] text-stone">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              <span>Secured by Wompi Colombia · No card data touches our server</span>
            </div>

            <div className="mt-3 flex items-center justify-center gap-2 text-[11px] text-gold">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Virtual Design Consultation unlocks immediately after payment</span>
            </div>
          </div>
        </div>
      </div>

      <PolicyModal
        open={policyModalOpen}
        onClose={() => setPolicyModalOpen(false)}
      />
    </div>
  );
}
