import { addDays, format, parseISO } from "date-fns";
import type { BlackoutDate, ConsultationSlot, StudioSettings } from "@/types/database";
import { getBogotaTodayIso } from "@/lib/availability";

function parseTimeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

function formatMinutes12h(totalMinutes: number): string {
  const hours24 = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  const period = hours24 >= 12 ? "PM" : "AM";
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${String(mins).padStart(2, "0")} ${period} COT`;
}

/**
 * Generates available virtual consultation slots in UTC from Bogotá (UTC-5) studio hours.
 * Colombia does not observe DST, so America/Bogota is strictly UTC-05:00 year-round.
 */
export function generateConsultationSlots(params: {
  settings: StudioSettings;
  blackouts: BlackoutDate[];
  bookedStartUtcs: string[];
  daysAhead?: number;
  now?: Date;
}): ConsultationSlot[] {
  const {
    settings,
    blackouts,
    bookedStartUtcs,
    daysAhead = 21,
    now = new Date(),
  } = params;

  const {
    consultation_hours_cot: hours,
    consultation_duration_minutes: durationMinutes,
  } = settings;

  const startMin = parseTimeToMinutes(hours.start);
  const endMin = parseTimeToMinutes(hours.end);
  const slotDuration = Math.max(15, durationMinutes || 30);

  const bookedSet = new Set(
    bookedStartUtcs.map((iso) => new Date(iso).toISOString())
  );
  const studioBlackouts = new Set(
    blackouts.filter((b) => b.artist_id === null).map((b) => b.blocked_date)
  );

  // Minimum 2-hour notice for consultation scheduling
  const minCutoffMs = now.getTime() + 2 * 60 * 60 * 1000;
  const todayBogota = parseISO(getBogotaTodayIso(now));
  const slots: ConsultationSlot[] = [];

  for (let offset = 0; offset < daysAhead; offset++) {
    const dayDate = addDays(todayBogota, offset);
    const cotDateIso = format(dayDate, "yyyy-MM-dd");

    if (studioBlackouts.has(cotDateIso)) {
      continue;
    }

    // Determine day of week in COT (0 = Sunday ... 6 = Saturday)
    const [y, m, d] = cotDateIso.split("-").map(Number);
    const utcMidnight = new Date(Date.UTC(y, m - 1, d, 0, 0, 0));
    const dayOfWeek = utcMidnight.getUTCDay();

    if (!hours.days.includes(dayOfWeek)) {
      continue;
    }

    for (let min = startMin; min + slotDuration <= endMin; min += slotDuration) {
      const hourCot = Math.floor(min / 60);
      const minuteCot = min % 60;

      // Convert COT (UTC-5) to UTC by adding 5 hours
      const slotStartDate = new Date(
        Date.UTC(y, m - 1, d, hourCot + 5, minuteCot, 0, 0)
      );

      if (slotStartDate.getTime() < minCutoffMs) {
        continue;
      }

      const startIso = slotStartDate.toISOString();
      if (bookedSet.has(startIso)) {
        continue;
      }

      const slotEndDate = new Date(
        slotStartDate.getTime() + slotDuration * 60 * 1000
      );

      slots.push({
        startUtc: startIso,
        endUtc: slotEndDate.toISOString(),
        cotDate: cotDateIso,
        cotTimeLabel: formatMinutes12h(min),
      });
    }
  }

  return slots;
}
