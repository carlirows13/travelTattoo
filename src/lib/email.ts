import { Resend } from "resend";
import { formatCopFromCents, formatDateReadable, formatUsd } from "@/lib/utils";

function getResendClient(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return null;
  return new Resend(apiKey);
}

function getFromEmail(): string {
  return (
    process.env.RESEND_FROM_EMAIL ||
    "TravelTattoo Concierge <onboarding@resend.dev>"
  );
}

export function getAdminNotificationEmail(): string {
  return process.env.ADMIN_NOTIFICATION_EMAIL || "carlirows@gmail.com";
}

function getAppBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
    "http://localhost:3000"
  );
}

function wrapEmailLayout(title: string, bodyHtml: string): string {
  return `
  <div style="background-color:#0A0A0B;color:#F5F3EE;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;padding:32px 20px;">
    <div style="max-width:620px;margin:0 auto;background-color:#121215;border:1px solid #26262B;border-radius:12px;overflow:hidden;">
      <div style="padding:24px 28px;border-bottom:1px solid #26262B;">
        <div style="font-size:11px;letter-spacing:0.22em;text-transform:uppercase;color:#C8A25A;margin-bottom:6px;">TravelTattoo · Bogotá Flagship Studio</div>
        <h1 style="margin:0;font-size:22px;font-weight:600;color:#F5F3EE;">${title}</h1>
      </div>
      <div style="padding:28px;font-size:14px;line-height:1.65;color:#D6D3CD;">
        ${bodyHtml}
      </div>
      <div style="padding:18px 28px;border-top:1px solid #26262B;font-size:12px;color:#A3A09A;">
        TravelTattoo Studio · Bogotá, Colombia · Round-trip airfare is excluded from all packages.
      </div>
    </div>
  </div>`;
}

export async function sendBookingConfirmedEmails(params: {
  referenceCode: string;
  confirmationToken: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  clientLocation: string;
  packageName: string;
  artistName: string;
  startDate: string;
  depositUsd: number;
  depositCopCents: number;
  balanceDueUsd: number;
  paymentMethod: string;
  wompiTransactionId: string;
}): Promise<void> {
  const resend = getResendClient();
  if (!resend) {
    console.warn("[Resend] RESEND_API_KEY not configured; skipping booking confirmation emails.");
    return;
  }

  const from = getFromEmail();
  const adminEmail = getAdminNotificationEmail();
  const confirmationUrl = `${getAppBaseUrl()}/booking/confirmation?reference=${encodeURIComponent(
    params.referenceCode
  )}&token=${encodeURIComponent(params.confirmationToken)}`;

  const clientHtml = wrapEmailLayout(
    "Your Bogotá Tattoo Date Is Locked",
    `
      <p>Hi ${escapeHtml(params.clientName)},</p>
      <p>Your 25% deposit has been verified and your tattoo start date in Bogotá is officially locked.</p>
      <div style="background:#1A1A1F;border:1px solid #2C2C33;border-radius:8px;padding:18px;margin:20px 0;">
        <div><strong style="color:#C8A25A;">Booking Reference:</strong> ${escapeHtml(params.referenceCode)}</div>
        <div><strong style="color:#C8A25A;">Package:</strong> ${escapeHtml(params.packageName)}</div>
        <div><strong style="color:#C8A25A;">Artist:</strong> ${escapeHtml(params.artistName)}</div>
        <div><strong style="color:#C8A25A;">Locked Tattoo Start Date:</strong> ${escapeHtml(
          formatDateReadable(params.startDate)
        )}</div>
        <div><strong style="color:#C8A25A;">25% Deposit Paid:</strong> ${formatUsd(
          params.depositUsd
        )} USD (${formatCopFromCents(params.depositCopCents)} COP)</div>
        <div><strong style="color:#C8A25A;">Remaining 75% Due at Studio Arrival:</strong> ${formatUsd(
          params.balanceDueUsd
        )} USD</div>
      </div>
      <p><strong>Next Step — Schedule Your Virtual Design Consultation:</strong><br/>
      Your payment unlocked access to our private Virtual Design Consultation scheduler. Choose a 30-minute video call slot in your local timezone below:</p>
      <p style="margin:24px 0;">
        <a href="${confirmationUrl}" style="background:#C8A25A;color:#0A0A0B;text-decoration:none;font-weight:600;padding:12px 22px;border-radius:8px;display:inline-block;">
          Schedule Your Virtual Design Consultation
        </a>
      </p>
      <p style="font-size:12px;color:#A3A09A;">Reminder: Round-trip flight tickets are not included. Please wait for your virtual design consultation confirmation before locking non-refundable flights if you need itinerary timing notes.</p>
    `
  );

  const adminHtml = wrapEmailLayout(
    `Confirmed Booking: ${params.referenceCode}`,
    `
      <p>A new 25% deposit has been confirmed.</p>
      <ul>
        <li><strong>Client:</strong> ${escapeHtml(params.clientName)} (${escapeHtml(
          params.clientEmail
        )})</li>
        <li><strong>Phone/WhatsApp:</strong> ${escapeHtml(params.clientPhone)}</li>
        <li><strong>Location:</strong> ${escapeHtml(params.clientLocation)}</li>
        <li><strong>Package:</strong> ${escapeHtml(params.packageName)}</li>
        <li><strong>Artist:</strong> ${escapeHtml(params.artistName)}</li>
        <li><strong>Locked Start Date:</strong> ${escapeHtml(params.startDate)}</li>
        <li><strong>Deposit:</strong> ${formatUsd(params.depositUsd)} / ${formatCopFromCents(
          params.depositCopCents
        )}</li>
        <li><strong>Payment Method / Tx ID:</strong> ${escapeHtml(
          params.paymentMethod || "Wompi"
        )} (${escapeHtml(params.wompiTransactionId)})</li>
      </ul>
      <p><a href="${confirmationUrl}" style="color:#C8A25A;">View Client Confirmation Page</a></p>
    `
  );

  await Promise.allSettled([
    resend.emails.send({
      from,
      to: params.clientEmail,
      subject: `TravelTattoo Booking Confirmed (${params.referenceCode}) — Schedule Your Design Call`,
      html: clientHtml,
    }),
    resend.emails.send({
      from,
      to: adminEmail,
      subject: `[TravelTattoo] New Confirmed Deposit ${params.referenceCode} — ${params.clientName}`,
      html: adminHtml,
    }),
  ]);
}

export async function sendConsultationScheduledEmails(params: {
  referenceCode: string;
  clientName: string;
  clientEmail: string;
  artistName: string;
  packageName: string;
  tattooStartDate: string;
  scheduledStartUtc: string;
  clientTimezone: string;
  meetingUrl: string;
  icsContent: string;
}): Promise<void> {
  const resend = getResendClient();
  if (!resend) {
    console.warn("[Resend] RESEND_API_KEY not configured; skipping consultation invite emails.");
    return;
  }

  const from = getFromEmail();
  const adminEmail = getAdminNotificationEmail();

  const startDt = new Date(params.scheduledStartUtc);
  const clientFormatted = new Intl.DateTimeFormat("en-US", {
    timeZone: params.clientTimezone || "America/New_York",
    dateStyle: "full",
    timeStyle: "short",
    timeZoneName: "short",
  }).format(startDt);

  const bogotaFormatted = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Bogota",
    dateStyle: "full",
    timeStyle: "short",
  }).format(startDt);

  const attachment = {
    filename: `TravelTattoo-Consultation-${params.referenceCode}.ics`,
    content: Buffer.from(params.icsContent, "utf8").toString("base64"),
  };

  const clientHtml = wrapEmailLayout(
    "Virtual Design Consultation Confirmed",
    `
      <p>Hi ${escapeHtml(params.clientName)},</p>
      <p>Your Virtual Design Consultation with TravelTattoo is confirmed. A calendar invite (<code>.ics</code>) is attached to this email.</p>
      <div style="background:#1A1A1F;border:1px solid #2C2C33;border-radius:8px;padding:18px;margin:20px 0;">
        <div><strong style="color:#C8A25A;">Booking Reference:</strong> ${escapeHtml(params.referenceCode)}</div>
        <div><strong style="color:#C8A25A;">Your Local Time:</strong> ${escapeHtml(clientFormatted)}</div>
        <div><strong style="color:#C8A25A;">Bogotá Studio Time (COT):</strong> ${escapeHtml(bogotaFormatted)} COT</div>
        <div><strong style="color:#C8A25A;">Artist:</strong> ${escapeHtml(params.artistName)}</div>
        <div><strong style="color:#C8A25A;">Locked Tattoo Date:</strong> ${escapeHtml(
          formatDateReadable(params.tattooStartDate)
        )}</div>
        <div><strong style="color:#C8A25A;">Meeting Link:</strong> <a href="${escapeHtml(
          params.meetingUrl
        )}" style="color:#D9B46C;">${escapeHtml(params.meetingUrl)}</a></div>
      </div>
      <p>During this 30-minute session, we will finalize your concept, placement sizing, and Bogotá weekend hospitality details.</p>
    `
  );

  const adminHtml = wrapEmailLayout(
    `Consultation Scheduled: ${params.referenceCode}`,
    `
      <p><strong>${escapeHtml(params.clientName)}</strong> (${escapeHtml(
        params.clientEmail
      )}) scheduled their Virtual Design Consultation.</p>
      <ul>
        <li><strong>Bogotá Time (COT):</strong> ${escapeHtml(bogotaFormatted)} COT</li>
        <li><strong>Client Local Time (${escapeHtml(params.clientTimezone)}):</strong> ${escapeHtml(
          clientFormatted
        )}</li>
        <li><strong>Package / Artist:</strong> ${escapeHtml(params.packageName)} / ${escapeHtml(
          params.artistName
        )}</li>
        <li><strong>Locked Tattoo Date:</strong> ${escapeHtml(params.tattooStartDate)}</li>
        <li><strong>Meeting Link:</strong> ${escapeHtml(params.meetingUrl)}</li>
      </ul>
    `
  );

  await Promise.allSettled([
    resend.emails.send({
      from,
      to: params.clientEmail,
      subject: `TravelTattoo Consultation Invite (${params.referenceCode})`,
      html: clientHtml,
      attachments: [attachment],
    }),
    resend.emails.send({
      from,
      to: adminEmail,
      subject: `[TravelTattoo] Consultation Scheduled — ${params.referenceCode} (${bogotaFormatted} COT)`,
      html: adminHtml,
      attachments: [attachment],
    }),
  ]);
}

export async function sendAssessmentNotificationEmail(params: {
  assessmentId: string;
  clientName: string;
  clientEmail: string;
  selectedStyles: string[];
  placement: string;
  sizeEstimate: string;
  ideaDescription: string;
  matchedArtistName: string;
  referenceImageCount: number;
}): Promise<void> {
  const resend = getResendClient();
  if (!resend) {
    console.warn("[Resend] RESEND_API_KEY not configured; skipping assessment notification.");
    return;
  }

  const html = wrapEmailLayout(
    "New Artist-Matching Assessment Submitted",
    `
      <p>A prospective client completed the TravelTattoo Artist Assessment.</p>
      <ul>
        <li><strong>Client:</strong> ${escapeHtml(params.clientName)} (${escapeHtml(
          params.clientEmail
        )})</li>
        <li><strong>Recommended Match:</strong> ${escapeHtml(params.matchedArtistName)}</li>
        <li><strong>Selected Styles:</strong> ${escapeHtml(params.selectedStyles.join(", "))}</li>
        <li><strong>Placement:</strong> ${escapeHtml(params.placement)}</li>
        <li><strong>Size Scope:</strong> ${escapeHtml(params.sizeEstimate)}</li>
        <li><strong>Reference Images Uploaded:</strong> ${params.referenceImageCount}</li>
      </ul>
      <p><strong>Concept Description:</strong><br/>${escapeHtml(params.ideaDescription)}</p>
      <p style="font-size:12px;color:#A3A09A;">Assessment ID: ${escapeHtml(
        params.assessmentId
      )} — View private reference image previews in the Admin Panel.</p>
    `
  );

  await resend.emails
    .send({
      from: getFromEmail(),
      to: getAdminNotificationEmail(),
      subject: `[TravelTattoo] New Artist Assessment: ${params.clientName} → ${params.matchedArtistName}`,
      html,
    })
    .catch((err) => {
      console.error("[Resend] Failed to send assessment notification:", err);
    });
}

export async function sendInquiryNotificationEmail(params: {
  name: string;
  email: string;
  location: string;
  preferredStyle: string;
  preferredMonth: string;
  requestedDate: string | null;
  requestedArtistName: string | null;
  message: string;
}): Promise<void> {
  const resend = getResendClient();
  if (!resend) {
    console.warn("[Resend] RESEND_API_KEY not configured; skipping inquiry notification.");
    return;
  }

  const html = wrapEmailLayout(
    "New Pre-Booking Concierge Inquiry",
    `
      <ul>
        <li><strong>Name:</strong> ${escapeHtml(params.name)}</li>
        <li><strong>Email:</strong> ${escapeHtml(params.email)}</li>
        <li><strong>Location:</strong> ${escapeHtml(params.location)}</li>
        <li><strong>Preferred Style:</strong> ${escapeHtml(params.preferredStyle || "Not specified")}</li>
        <li><strong>Preferred Month:</strong> ${escapeHtml(params.preferredMonth || "Flexible")}</li>
        ${
          params.requestedDate
            ? `<li><strong>Requested Date (Unavailable Fallback):</strong> ${escapeHtml(
                params.requestedDate
              )}</li>`
            : ""
        }
        ${
          params.requestedArtistName
            ? `<li><strong>Requested Artist:</strong> ${escapeHtml(params.requestedArtistName)}</li>`
            : ""
        }
      </ul>
      <p><strong>Message:</strong><br/>${escapeHtml(params.message)}</p>
    `
  );

  await resend.emails
    .send({
      from: getFromEmail(),
      to: getAdminNotificationEmail(),
      replyTo: params.email,
      subject: `[TravelTattoo] New Inquiry from ${params.name} (${params.location})`,
      html,
    })
    .catch((err) => {
      console.error("[Resend] Failed to send inquiry notification:", err);
    });
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
