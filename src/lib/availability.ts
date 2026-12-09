import { addDays, format, parseISO } from "date-fns";
import type {
  Artist,
  AvailabilityDay,
  BlackoutDate,
  StudioSettings,
} from "@/types/database";

export interface ConfirmedBookingSummary {
  start_date: string;
  artist_id: string | null;
  status: string;
}

const CONFIRMED_STATUSES = new Set(["CONFIRMED", "RESCHEDULED"]);

/**
 * Returns today's YYYY-MM-DD in Bogotá (America/Bogota, UTC-5).
 */
export function getBogotaTodayIso(now: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Bogota",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(now);
}

export function getEarliestBookableDateIso(
  minLeadDays: number,
  now: Date = new Date()
): string {
  const bogotaToday = parseISO(getBogotaTodayIso(now));
  return format(addDays(bogotaToday, minLeadDays), "yyyy-MM-dd");
}

/**
 * Evaluates a single YYYY-MM-DD date against lead time, studio/artist blackouts,
 * studio-wide daily capacity, and artist daily capacity.
 * Note: Only CONFIRMED and RESCHEDULED bookings consume capacity (PENDING_PAYMENT does not lock dates).
 */
export function evaluateDateAvailability(params: {
  dateIso: string;
  artistId: string | null;
  artists: Artist[];
  blackouts: BlackoutDate[];
  confirmedBookings: ConfirmedBookingSummary[];
  settings: StudioSettings;
  now?: Date;
}): AvailabilityDay {
  const {
    dateIso,
    artistId,
    artists,
    blackouts,
    confirmedBookings,
    settings,
    now = new Date(),
  } = params;

  const earliestIso = getEarliestBookableDateIso(settings.min_lead_days, now);
  if (dateIso < earliestIso) {
    return {
      date: dateIso,
      available: false,
      status: "lead_time",
      reason: `Requires at least ${settings.min_lead_days} days advance notice.`,
      alternativeArtistsCount: 0,
    };
  }

  const studioBlackout = blackouts.find(
    (b) => b.artist_id === null && b.blocked_date === dateIso
  );
  if (studioBlackout) {
    return {
      date: dateIso,
      available: false,
      status: "blackout",
      reason: studioBlackout.reason || "Studio closed / private event.",
      alternativeArtistsCount: 0,
    };
  }

  const activeBookableArtists = artists.filter(
    (a) => a.is_active && a.daily_available
  );

  const dayConfirmed = confirmedBookings.filter(
    (b) => b.start_date === dateIso && CONFIRMED_STATUSES.has(b.status)
  );

  // Studio-wide daily capacity check
  if (dayConfirmed.length >= settings.max_daily_studio_bookings) {
    return {
      date: dateIso,
      available: false,
      status: "booked",
      reason: "Studio daily booking capacity reached for this date.",
      alternativeArtistsCount: 0,
    };
  }

  const isArtistOpenOnDate = (artist: Artist): boolean => {
    if (!artist.is_active || !artist.daily_available) return false;
    const artistBlackout = blackouts.some(
      (b) => b.artist_id === artist.id && b.blocked_date === dateIso
    );
    if (artistBlackout) return false;

    const artistBookingsCount = dayConfirmed.filter(
      (b) => b.artist_id === artist.id
    ).length;
    const maxForArtist = Math.min(
      artist.max_daily_bookings || 1,
      settings.max_daily_artist_bookings || 1
    );
    return artistBookingsCount < maxForArtist;
  };

  const openArtistsCount = activeBookableArtists.filter(isArtistOpenOnDate).length;

  if (!artistId) {
    // "Studio Best Match" — available if studio has capacity and at least 1 resident artist is open
    if (openArtistsCount === 0) {
      return {
        date: dateIso,
        available: false,
        status: "booked",
        reason: "All resident artists are booked on this date.",
        alternativeArtistsCount: 0,
      };
    }

    return {
      date: dateIso,
      available: true,
      status: "available",
      alternativeArtistsCount: openArtistsCount,
    };
  }

  const targetArtist = artists.find((a) => a.id === artistId);
  if (!targetArtist || !targetArtist.is_active || !targetArtist.daily_available) {
    return {
      date: dateIso,
      available: false,
      status: "artist_unavailable",
      reason: "Selected artist is currently unavailable for direct booking.",
      alternativeArtistsCount: openArtistsCount,
    };
  }

  const artistBlackout = blackouts.find(
    (b) => b.artist_id === targetArtist.id && b.blocked_date === dateIso
  );
  if (artistBlackout) {
    return {
      date: dateIso,
      available: false,
      status: "blackout",
      reason: artistBlackout.reason || `${targetArtist.name} is unavailable on this date.`,
      alternativeArtistsCount: openArtistsCount,
    };
  }

  if (!isArtistOpenOnDate(targetArtist)) {
    return {
      date: dateIso,
      available: false,
      status: "booked",
      reason: `${targetArtist.name} is already booked on this date.`,
      alternativeArtistsCount: openArtistsCount,
    };
  }

  return {
    date: dateIso,
    available: true,
    status: "available",
    alternativeArtistsCount: Math.max(0, openArtistsCount - 1),
  };
}

/**
 * Computes availability for every day in a `YYYY-MM` month.
 */
export function computeMonthAvailability(params: {
  month: string; // YYYY-MM
  artistId: string | null;
  artists: Artist[];
  blackouts: BlackoutDate[];
  confirmedBookings: ConfirmedBookingSummary[];
  settings: StudioSettings;
  now?: Date;
}): AvailabilityDay[] {
  const [yearStr, monthStr] = params.month.split("-");
  const year = Number(yearStr);
  const monthIndex = Number(monthStr) - 1;
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();

  const results: AvailabilityDay[] = [];
  for (let day = 1; day <= daysInMonth; day++) {
    const dateIso = `${yearStr}-${monthStr.padStart(2, "0")}-${String(day).padStart(
      2,
      "0"
    )}`;
    results.push(
      evaluateDateAvailability({
        dateIso,
        artistId: params.artistId,
        artists: params.artists,
        blackouts: params.blackouts,
        confirmedBookings: params.confirmedBookings,
        settings: params.settings,
        now: params.now,
      })
    );
  }

  return results;
}
