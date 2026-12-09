export interface ConsultationIcsParams {
  uid: string;
  bookingReference: string;
  clientName: string;
  clientEmail: string;
  artistName: string;
  packageName: string;
  tattooStartDate: string;
  startUtc: string;
  endUtc: string;
  meetingUrl: string;
  organizerEmail?: string;
}

function formatIcsUtcDate(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${date.getUTCFullYear()}` +
    `${pad(date.getUTCMonth() + 1)}` +
    `${pad(date.getUTCDate())}T` +
    `${pad(date.getUTCHours())}` +
    `${pad(date.getUTCMinutes())}` +
    `${pad(date.getUTCSeconds())}Z`
  );
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

/**
 * Generates an RFC 5545 compliant .ics calendar invitation for the Virtual Design Consultation.
 */
export function generateConsultationIcs(params: ConsultationIcsParams): string {
  const organizerEmail =
    params.organizerEmail ||
    process.env.ADMIN_NOTIFICATION_EMAIL ||
    "carlirows@gmail.com";

  const summary = escapeIcsText(
    `TravelTattoo Virtual Design Consultation — ${params.bookingReference}`
  );
  const description = escapeIcsText(
    `Virtual Design Consultation for your ${params.packageName} session in Bogotá.\n` +
      `Assigned Artist: ${params.artistName}\n` +
      `Locked Tattoo Start Date: ${params.tattooStartDate}\n` +
      `Meeting Link: ${params.meetingUrl}\n\n` +
      `Hosted by TravelTattoo Studio (Bogotá, Colombia).`
  );
  const location = escapeIcsText(params.meetingUrl);

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//TravelTattoo//Bogota Studio Concierge//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:REQUEST",
    "BEGIN:VEVENT",
    `UID:${escapeIcsText(params.uid)}@traveltattoo.co`,
    `DTSTAMP:${formatIcsUtcDate(new Date())}`,
    `DTSTART:${formatIcsUtcDate(params.startUtc)}`,
    `DTEND:${formatIcsUtcDate(params.endUtc)}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${description}`,
    `LOCATION:${location}`,
    `URL:${params.meetingUrl}`,
    `ORGANIZER;CN="TravelTattoo Concierge":mailto:${organizerEmail}`,
    `ATTENDEE;CN="${escapeIcsText(params.clientName)}";RSVP=TRUE:mailto:${params.clientEmail}`,
    "STATUS:CONFIRMED",
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return `${lines.join("\r\n")}\r\n`;
}
