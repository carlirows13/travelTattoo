export const POLICY_VERSION = "2026-01";

export const TATTOO_STYLES = [
  "Realism",
  "Black & Grey",
  "Color Realism",
  "Fine Line",
  "Micro-Realism",
  "Blackwork",
  "Neo-Traditional",
  "Old School",
  "Japanese",
  "Chicano / Black & Grey",
  "Ornamental",
] as const;

export const PLACEMENT_OPTIONS = [
  "Full Sleeve (Arm)",
  "Half Sleeve / Forearm",
  "Upper Arm / Shoulder",
  "Full Back",
  "Chest Panel",
  "Full Leg / Thigh",
  "Calf / Shin",
  "Ribs / Torso",
  "Neck / Hand / Fine Accent",
] as const;

export const SIZE_ESTIMATE_OPTIONS = [
  { value: "small", label: "Focused Accent (4–6 inches / 10–15 cm)" },
  { value: "medium", label: "Medium Statement (6–10 inches / 15–25 cm)" },
  { value: "large", label: "Large Panel (Half-Sleeve / Chest / Thigh)" },
  { value: "xlarge", label: "Monumental Multi-Day (Full Sleeve / Full Back)" },
] as const;

export const DEPOSIT_POLICY_CLAUSES = [
  {
    title: "1. 25% Deposit Is Strictly Non-Refundable",
    body: "Your 25% deposit immediately reserves your tattoo artist's dedicated calendar date(s), initiates custom design preparation, and secures concierge hospitality coordination in Bogotá. Because artist and hotel capacity are exclusively locked upon payment, all deposits are strictly non-refundable.",
  },
  {
    title: "2. One-Time Rescheduling Window (21-Day Notice)",
    body: "Locked start dates may be rescheduled once only with at least 21 calendar days written notice prior to your scheduled tattoo start date, subject to studio and artist availability within 6 months of the original booking. Rescheduling requests made inside 21 days of your start date result in deposit forfeiture.",
  },
  {
    title: "3. Forfeiture Conditions",
    body: "Deposits are forfeited in full for no-shows, arriving intoxicated or impaired, failing to disclose medical conditions or medications affecting tattooing or optional IV pain-management add-ons, or requesting material changes to the approved concept, body placement, or scale on the day of your session.",
  },
  {
    title: "4. Remaining 75% Balance Due at Studio Arrival",
    body: "The remaining 75% balance of your package and selected add-ons is payable directly at the Bogotá flagship studio upon arrival prior to the start of your tattoo session.",
  },
  {
    title: "5. Airfare Excluded & Travel Insurance Recommended",
    body: "Round-trip airfare and flight tickets are NOT included in any TravelTattoo package. TravelTattoo locks your tattoo start date and coordinates your Bogotá hotel and itinerary around it, but is not responsible for airline cancellations, flight delays, passport/visa issues, or travel disruptions. Comprehensive travel insurance is strongly recommended.",
  },
] as const;

export const PAIN_MANAGEMENT_MEDICAL_NOTICE =
  "Medical Screening Notice: Optional pain-management add-ons—including The Pain Pump (IV Analgesia & Anti-Inflammatory Drip)—are subject to mandatory pre-session medical screening, vitals evaluation, and final clinical approval by our licensed healthcare professional in Bogotá. Accurate disclosure of all allergies, medications, and health conditions is required.";
