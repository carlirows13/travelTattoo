"use client";

import type {
  Addon,
  Artist,
  Assessment,
  BlackoutDate,
  Booking,
  Consultation,
  Inquiry,
  Package,
  Payment,
  StudioSettings,
} from "@/types/database";

export interface AdminAssessmentWithUrls extends Assessment {
  signed_reference_urls: string[];
}

export interface AdminOverviewData {
  adminEmail: string;
  settings: StudioSettings;
  bookings: Booking[];
  payments: Payment[];
  consultations: Consultation[];
  artists: Artist[];
  packages: Package[];
  addons: Addon[];
  blackouts: BlackoutDate[];
  assessments: AdminAssessmentWithUrls[];
  inquiries: Inquiry[];
}
