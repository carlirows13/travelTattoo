export type BookingStatus =
  | "PENDING_PAYMENT"
  | "CONFIRMED"
  | "PAYMENT_FAILED"
  | "RESCHEDULED"
  | "CANCELLED"
  | "COMPLETED";

export type ConsultationStatus =
  | "SCHEDULED"
  | "RESCHEDULED"
  | "COMPLETED"
  | "CANCELLED";

export type LeadStatus = "NEW" | "CONTACTED" | "CONVERTED" | "ARCHIVED";

export interface AdminUser {
  id: string;
  email: string;
  role: string;
  created_at: string;
}

export interface Artist {
  id: string;
  name: string;
  slug: string;
  role_title: string;
  bio: string;
  styles: string[];
  awards: string[];
  avatar_url: string;
  portfolio_urls: string[];
  is_owner: boolean;
  is_active: boolean;
  daily_available: boolean;
  max_daily_bookings: number;
  display_order: number;
  created_at: string;
}

export interface Package {
  id: string;
  name: string;
  slug: string;
  tagline: string;
  description: string;
  price_usd: number;
  nights: number;
  session_scope: string;
  inclusions: string[];
  is_featured: boolean;
  is_active: boolean;
  display_order: number;
  created_at: string;
}

export interface Addon {
  id: string;
  name: string;
  slug: string;
  category: string;
  description: string;
  medical_disclaimer: string;
  price_usd: number;
  is_active: boolean;
  display_order: number;
  created_at: string;
}

export interface BlackoutDate {
  id: string;
  artist_id: string | null;
  blocked_date: string;
  reason: string;
  created_at: string;
}

export interface ConsultationHoursCot {
  days: number[]; // 0 = Sun ... 6 = Sat
  start: string; // "HH:mm"
  end: string; // "HH:mm"
}

export interface StudioSettings {
  min_lead_days: number;
  max_daily_studio_bookings: number;
  max_daily_artist_bookings: number;
  deposit_percentage: number;
  usd_to_cop_rate: number;
  consultation_hours_cot: ConsultationHoursCot;
  consultation_duration_minutes: number;
  default_meeting_url: string;
}

export interface Assessment {
  id: string;
  client_name: string;
  client_email: string;
  selected_styles: string[];
  placement: string;
  size_estimate: string;
  idea_description: string;
  reference_image_paths: string[];
  matched_artist_id: string | null;
  status: LeadStatus;
  created_at: string;
}

export interface Booking {
  id: string;
  reference_code: string;
  confirmation_token: string;
  package_id: string;
  artist_id: string | null;
  assessment_id: string | null;
  start_date: string;
  addon_ids: string[];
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
  status: BookingStatus;
  policy_version: string;
  policy_accepted_at: string;
  client_ip: string;
  client_user_agent: string;
  internal_notes: string;
  created_at: string;
  updated_at: string;
}

export interface Consultation {
  id: string;
  booking_id: string;
  scheduled_start_utc: string;
  scheduled_end_utc: string;
  client_timezone: string;
  meeting_url: string;
  status: ConsultationStatus;
  notes: string;
  created_at: string;
}

export interface Payment {
  id: string;
  booking_id: string;
  provider: string;
  wompi_transaction_id: string | null;
  wompi_reference: string;
  payment_method_type: string;
  amount_in_cents: number;
  currency: string;
  status: string;
  raw_webhook_payload: Record<string, unknown>;
  created_at: string;
}

export interface Inquiry {
  id: string;
  name: string;
  email: string;
  location: string;
  preferred_style: string;
  preferred_month: string;
  requested_date: string | null;
  requested_artist_id: string | null;
  message: string;
  status: LeadStatus;
  created_at: string;
}

export type DayAvailabilityStatus =
  | "available"
  | "lead_time"
  | "blackout"
  | "booked"
  | "artist_unavailable";

export interface AvailabilityDay {
  date: string; // YYYY-MM-DD
  available: boolean;
  status: DayAvailabilityStatus;
  reason?: string;
  alternativeArtistsCount: number;
}

export interface ConsultationSlot {
  startUtc: string;
  endUtc: string;
  cotDate: string;
  cotTimeLabel: string;
}
