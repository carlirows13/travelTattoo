import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  calculateBookingPricing,
  computeWompiIntegritySignature,
  isPublicRedirectUrl,
  parseWompiPhone,
  verifyWompiWebhookSignature,
} from "@/lib/wompi";
import { matchArtist } from "@/lib/matching";
import {
  computeMonthAvailability,
  evaluateDateAvailability,
} from "@/lib/availability";
import { generateConsultationSlots } from "@/lib/consultations";
import { generateConsultationIcs } from "@/lib/ics";
import type { Artist, BlackoutDate, StudioSettings } from "@/types/database";

const MOCK_SETTINGS: StudioSettings = {
  min_lead_days: 14,
  max_daily_studio_bookings: 4,
  max_daily_artist_bookings: 1,
  deposit_percentage: 25,
  usd_to_cop_rate: 4150,
  consultation_hours_cot: {
    days: [0, 1, 2, 3, 4, 5, 6],
    start: "09:00",
    end: "19:00",
  },
  consultation_duration_minutes: 30,
  default_meeting_url: "https://meet.google.com/traveltattoo-consult",
};

const MOCK_ARTISTS: Artist[] = [
  {
    id: "artist-1",
    name: "Cinturia",
    slug: "cinturia",
    role_title: "Founder & Master Realism Director",
    bio: "Master artist",
    styles: ["Realism", "Black & Grey"],
    awards: ["Best of Show"],
    avatar_url: "",
    portfolio_urls: [],
    is_owner: true,
    is_active: true,
    daily_available: true,
    max_daily_bookings: 1,
    display_order: 1,
    created_at: "2026-01-01T00:00:00Z",
  },
  {
    id: "artist-2",
    name: "Valeria Rojas",
    slug: "valeria-rojas",
    role_title: "Fine Line & Micro-Realism",
    bio: "Fine line specialist",
    styles: ["Fine Line", "Micro-Realism"],
    awards: ["Best Fine Line"],
    avatar_url: "",
    portfolio_urls: [],
    is_owner: false,
    is_active: true,
    daily_available: true,
    max_daily_bookings: 1,
    display_order: 2,
    created_at: "2026-01-01T00:00:00Z",
  },
];

describe("Wompi integrity & webhook verification", () => {
  it("computes SHA-256 integrity signature with and without expirationTime", () => {
    const sig1 = computeWompiIntegritySignature({
      reference: "TT-2026-ABC123",
      amountInCents: 290500000,
      currency: "COP",
      integritySecret: "test_integrity_secret",
    });

    const expected1 = crypto
      .createHash("sha256")
      .update("TT-2026-ABC123290500000COPtest_integrity_secret")
      .digest("hex");

    expect(sig1).toBe(expected1);

    const sig2 = computeWompiIntegritySignature({
      reference: "TT-2026-ABC123",
      amountInCents: 290500000,
      currency: "COP",
      expirationTime: "2026-12-31T23:59:59.000Z",
      integritySecret: "test_integrity_secret",
    });

    const expected2 = crypto
      .createHash("sha256")
      .update(
        "TT-2026-ABC123290500000COP2026-12-31T23:59:59.000Ztest_integrity_secret"
      )
      .digest("hex");

    expect(sig2).toBe(expected2);
  });

  it("validates dynamic Wompi webhook checksums and rejects tampered payloads", () => {
    const eventsSecret = "test_events_secret_123";
    const timestamp = 1765140000;
    const data = {
      transaction: {
        id: "tx-999",
        status: "APPROVED",
        amount_in_cents: 290500000,
      },
    };
    const properties = [
      "transaction.id",
      "transaction.status",
      "transaction.amount_in_cents",
    ];
    const expectedChecksum = crypto
      .createHash("sha256")
      .update(`tx-999APPROVED290500000${timestamp}${eventsSecret}`)
      .digest("hex")
      .toUpperCase();

    expect(
      verifyWompiWebhookSignature({
        body: {
          event: "transaction.updated",
          data,
          signature: { properties, checksum: expectedChecksum },
          timestamp,
        },
        headerChecksum: expectedChecksum,
        eventsSecret,
      })
    ).toBe(true);

    // Tampered amount must fail
    expect(
      verifyWompiWebhookSignature({
        body: {
          event: "transaction.updated",
          data: {
            transaction: {
              id: "tx-999",
              status: "APPROVED",
              amount_in_cents: 100,
            },
          },
          signature: { properties, checksum: expectedChecksum },
          timestamp,
        },
        headerChecksum: expectedChecksum,
        eventsSecret,
      })
    ).toBe(false);

    // Missing header must fail
    expect(
      verifyWompiWebhookSignature({
        body: {
          event: "transaction.updated",
          data,
          signature: { properties },
          timestamp,
        },
        headerChecksum: null,
        eventsSecret,
      })
    ).toBe(false);
  });

  it("calculates server-side 25% deposit in USD and integer COP cents", () => {
    const pricing = calculateBookingPricing({
      packagePriceUsd: 2800,
      addonsPriceUsd: 450,
      depositPercentage: 25,
      exchangeRateCop: 4150,
    });

    expect(pricing.totalPriceUsd).toBe(3250);
    expect(pricing.depositAmountUsd).toBe(812.5);
    expect(pricing.balanceDueUsd).toBe(2437.5);
    expect(pricing.depositAmountCop).toBe(3371875);
    expect(pricing.depositAmountCopCents).toBe(337187500);
    expect(Number.isInteger(pricing.depositAmountCopCents)).toBe(true);
  });
});

describe("Deterministic artist matching", () => {
  it("matches Fine Line + small accent to Valeria Rojas", () => {
    const result = matchArtist(MOCK_ARTISTS, {
      selectedStyles: ["Fine Line"],
      placement: "Neck / Hand / Fine Accent",
      sizeEstimate: "small",
    });
    expect(result.matchedArtist.slug).toBe("valeria-rojas");
  });

  it("matches Realism + Full Sleeve to Cinturia", () => {
    const result = matchArtist(MOCK_ARTISTS, {
      selectedStyles: ["Realism"],
      placement: "Full Sleeve (Arm)",
      sizeEstimate: "xlarge",
    });
    expect(result.matchedArtist.slug).toBe("cinturia");
  });
});

describe("Availability calendar rules", () => {
  const now = new Date("2026-12-01T15:00:00Z"); // 10:00 AM COT on 2026-12-01

  it("enforces lead time, blackouts, and confirmed-only capacity", () => {
    const blackouts: BlackoutDate[] = [
      {
        id: "b1",
        artist_id: null,
        blocked_date: "2026-12-25",
        reason: "Christmas",
        created_at: "2026-01-01T00:00:00Z",
      },
    ];

    // Inside 14-day lead time (Dec 10 < Dec 15)
    const tooSoon = evaluateDateAvailability({
      dateIso: "2026-12-10",
      artistId: "artist-1",
      artists: MOCK_ARTISTS,
      blackouts,
      confirmedBookings: [],
      settings: MOCK_SETTINGS,
      now,
    });
    expect(tooSoon.available).toBe(false);
    expect(tooSoon.status).toBe("lead_time");

    // Studio blackout
    const holiday = evaluateDateAvailability({
      dateIso: "2026-12-25",
      artistId: "artist-1",
      artists: MOCK_ARTISTS,
      blackouts,
      confirmedBookings: [],
      settings: MOCK_SETTINGS,
      now,
    });
    expect(holiday.available).toBe(false);
    expect(holiday.status).toBe("blackout");

    // PENDING_PAYMENT does NOT block date; CONFIRMED DOES block date for that artist
    const pendingIgnored = evaluateDateAvailability({
      dateIso: "2026-12-20",
      artistId: "artist-1",
      artists: MOCK_ARTISTS,
      blackouts,
      confirmedBookings: [
        {
          start_date: "2026-12-20",
          artist_id: "artist-1",
          status: "PENDING_PAYMENT",
        },
      ],
      settings: MOCK_SETTINGS,
      now,
    });
    expect(pendingIgnored.available).toBe(true);

    const confirmedBlocked = evaluateDateAvailability({
      dateIso: "2026-12-20",
      artistId: "artist-1",
      artists: MOCK_ARTISTS,
      blackouts,
      confirmedBookings: [
        {
          start_date: "2026-12-20",
          artist_id: "artist-1",
          status: "CONFIRMED",
        },
      ],
      settings: MOCK_SETTINGS,
      now,
    });
    expect(confirmedBlocked.available).toBe(false);
    expect(confirmedBlocked.status).toBe("booked");
    expect(confirmedBlocked.alternativeArtistsCount).toBe(1);
  });

  it("computes full month days accurately", () => {
    const days = computeMonthAvailability({
      month: "2026-12",
      artistId: null,
      artists: MOCK_ARTISTS,
      blackouts: [],
      confirmedBookings: [],
      settings: MOCK_SETTINGS,
      now,
    });
    expect(days).toHaveLength(31);
  });
});

describe("Consultation scheduler & RFC 5545 .ics invite", () => {
  it("converts COT hours to UTC and excludes already-booked slots", () => {
    const now = new Date("2026-12-07T12:00:00Z"); // 7:00 AM COT
    const firstSlotUtc = "2026-12-07T14:00:00.000Z"; // 9:00 AM COT (exactly +2h from now)

    const slots = generateConsultationSlots({
      settings: MOCK_SETTINGS,
      blackouts: [],
      bookedStartUtcs: [firstSlotUtc],
      daysAhead: 2,
      now,
    });

    expect(slots.length).toBeGreaterThan(10);
    expect(slots.some((s) => s.startUtc === firstSlotUtc)).toBe(false);
  });

  it("generates a valid RFC 5545 .ics calendar payload", () => {
    const ics = generateConsultationIcs({
      uid: "consult-123",
      bookingReference: "TT-2026-ABC123",
      clientName: "Morgan Vance",
      clientEmail: "morgan@example.com",
      artistName: "Cinturia",
      packageName: "Bogotá Signature",
      tattooStartDate: "2027-01-15",
      startUtc: "2026-12-10T15:00:00.000Z",
      endUtc: "2026-12-10T15:30:00.000Z",
      meetingUrl: "https://meet.google.com/traveltattoo-consult",
      organizerEmail: "carlirows@gmail.com",
    });

    expect(ics).toContain("BEGIN:VCALENDAR\r\n");
    expect(ics).toContain("BEGIN:VEVENT\r\n");
    expect(ics).toContain("DTSTART:20261210T150000Z\r\n");
    expect(ics).toContain("DTEND:20261210T153000Z\r\n");
    expect(ics).toContain(
      "LOCATION:https://meet.google.com/traveltattoo-consult\r\n"
    );
    expect(ics).toContain("END:VCALENDAR\r\n");
  });

  it("parses international and North American phone numbers for Wompi customerData", () => {
    expect(parseWompiPhone("+573196557245")).toEqual({
      phoneNumberPrefix: "+57",
      phoneNumber: "3196557245",
    });
    expect(parseWompiPhone("+1 (305) 555-0192")).toEqual({
      phoneNumberPrefix: "+1",
      phoneNumber: "3055550192",
    });
    expect(parseWompiPhone("305-555-0192")).toEqual({
      phoneNumberPrefix: "+1",
      phoneNumber: "3055550192",
    });
    expect(parseWompiPhone("12345")).toBeNull();
  });

  it("filters out localhost/private redirectUrls that trigger Wompi CloudFront 403", () => {
    expect(
      isPublicRedirectUrl("http://localhost:3000/booking/confirmation?reference=TT-1")
    ).toBe(false);
    expect(
      isPublicRedirectUrl("http://127.0.0.1:3000/booking/confirmation")
    ).toBe(false);
    expect(
      isPublicRedirectUrl(
        "https://traveltattoo.vercel.app/booking/confirmation?reference=TT-1&token=abc"
      )
    ).toBe(true);
  });
});
