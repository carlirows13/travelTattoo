import { createAdminSupabaseClient, hasSupabaseAdminConfig } from "@/lib/supabase/admin";
import type { ConsultationHoursCot, StudioSettings } from "@/types/database";

export const DEFAULT_STUDIO_SETTINGS: StudioSettings = {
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
  default_meeting_url:
    process.env.DEFAULT_CONSULTATION_MEETING_URL ||
    "https://meet.google.com/traveltattoo-consult",
};

export async function getStudioSettings(): Promise<StudioSettings> {
  if (!hasSupabaseAdminConfig()) {
    return DEFAULT_STUDIO_SETTINGS;
  }

  try {
    const supabase = createAdminSupabaseClient();
    const { data, error } = await supabase
      .from("studio_settings")
      .select("key, value");

    if (error || !data) {
      if (error) {
        console.error("[getStudioSettings] query failed:", error.message);
      }
      return DEFAULT_STUDIO_SETTINGS;
    }

    const map = new Map<string, unknown>(data.map((row) => [row.key, row.value]));

    const num = (key: string, fallback: number): number => {
      const val = map.get(key);
      const parsed = typeof val === "number" ? val : Number(val);
      return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
    };

    const str = (key: string, fallback: string): string => {
      const val = map.get(key);
      return typeof val === "string" && val.trim().length > 0 ? val : fallback;
    };

    const rawHours = map.get("consultation_hours_cot") as
      | Partial<ConsultationHoursCot>
      | undefined;

    const consultation_hours_cot: ConsultationHoursCot = {
      days: Array.isArray(rawHours?.days)
        ? rawHours.days.map(Number).filter((d) => d >= 0 && d <= 6)
        : DEFAULT_STUDIO_SETTINGS.consultation_hours_cot.days,
      start:
        typeof rawHours?.start === "string"
          ? rawHours.start
          : DEFAULT_STUDIO_SETTINGS.consultation_hours_cot.start,
      end:
        typeof rawHours?.end === "string"
          ? rawHours.end
          : DEFAULT_STUDIO_SETTINGS.consultation_hours_cot.end,
    };

    return {
      min_lead_days: num("min_lead_days", DEFAULT_STUDIO_SETTINGS.min_lead_days),
      max_daily_studio_bookings: num(
        "max_daily_studio_bookings",
        DEFAULT_STUDIO_SETTINGS.max_daily_studio_bookings
      ),
      max_daily_artist_bookings: num(
        "max_daily_artist_bookings",
        DEFAULT_STUDIO_SETTINGS.max_daily_artist_bookings
      ),
      deposit_percentage: num(
        "deposit_percentage",
        DEFAULT_STUDIO_SETTINGS.deposit_percentage
      ),
      usd_to_cop_rate: num(
        "usd_to_cop_rate",
        DEFAULT_STUDIO_SETTINGS.usd_to_cop_rate
      ),
      consultation_hours_cot,
      consultation_duration_minutes: num(
        "consultation_duration_minutes",
        DEFAULT_STUDIO_SETTINGS.consultation_duration_minutes
      ),
      default_meeting_url: str(
        "default_meeting_url",
        DEFAULT_STUDIO_SETTINGS.default_meeting_url
      ),
    };
  } catch (err) {
    console.error("[getStudioSettings] unexpected error:", err);
    return DEFAULT_STUDIO_SETTINGS;
  }
}
