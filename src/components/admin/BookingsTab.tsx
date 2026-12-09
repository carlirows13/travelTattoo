"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Eye, Loader2, Save, X } from "lucide-react";
import { formatCopFromCents, formatDateReadable, formatUsd } from "@/lib/utils";
import type { AdminOverviewData } from "@/components/admin/types";
import type { Booking, BookingStatus, Payment } from "@/types/database";

interface BookingsTabProps {
  data: AdminOverviewData;
  onReload: () => Promise<void>;
}

const STATUS_FILTERS: Array<"ALL" | BookingStatus> = [
  "ALL",
  "PENDING_PAYMENT",
  "CONFIRMED",
  "PAYMENT_FAILED",
  "RESCHEDULED",
  "CANCELLED",
  "COMPLETED",
];

export function BookingsTab({ data, onReload }: BookingsTabProps) {
  const [statusFilter, setStatusFilter] = useState<"ALL" | BookingStatus>("ALL");
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [editStatus, setEditStatus] = useState<BookingStatus>("CONFIRMED");
  const [editStartDate, setEditStartDate] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [editMeetingUrl, setEditMeetingUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [overrideNote, setOverrideNote] = useState("");
  const [markingPaid, setMarkingPaid] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const packageMap = useMemo(
    () => new Map(data.packages.map((p) => [p.id, p])),
    [data.packages]
  );
  const artistMap = useMemo(
    () => new Map(data.artists.map((a) => [a.id, a])),
    [data.artists]
  );
  const addonMap = useMemo(
    () => new Map(data.addons.map((a) => [a.id, a])),
    [data.addons]
  );
  const consultationMap = useMemo(
    () => new Map(data.consultations.map((c) => [c.booking_id, c])),
    [data.consultations]
  );
  const paymentMap = useMemo(() => {
    const map = new Map<string, Payment>();
    for (const p of data.payments) {
      if (!map.has(p.booking_id)) {
        map.set(p.booking_id, p);
      }
    }
    return map;
  }, [data.payments]);
  const assessmentMap = useMemo(
    () => new Map(data.assessments.map((a) => [a.id, a])),
    [data.assessments]
  );

  const filteredBookings = useMemo(() => {
    if (statusFilter === "ALL") return data.bookings;
    return data.bookings.filter((b) => b.status === statusFilter);
  }, [data.bookings, statusFilter]);

  const openModal = (b: Booking) => {
    setSelectedBooking(b);
    setEditStatus(b.status);
    setEditStartDate(b.start_date);
    setEditNotes(b.internal_notes || "");
    const c = consultationMap.get(b.id);
    setEditMeetingUrl(c?.meeting_url || data.settings.default_meeting_url);
    setOverrideNote("");
    setFeedback(null);
  };

  const handleSaveChanges = async () => {
    if (!selectedBooking) return;
    setSaving(true);
    setFeedback(null);
    try {
      const consultation = consultationMap.get(selectedBooking.id);
      const res = await fetch(`/api/admin/bookings/${selectedBooking.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: editStatus,
          start_date: editStartDate,
          internal_notes: editNotes,
          consultation_meeting_url: consultation ? editMeetingUrl : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Update failed.");
      await onReload();
      setFeedback("Booking updated.");
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Error saving changes.");
    } finally {
      setSaving(false);
    }
  };

  const handleManualOverridePaid = async () => {
    if (!selectedBooking) return;
    setMarkingPaid(true);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/admin/bookings/${selectedBooking.id}/mark-paid`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ note: overrideNote }),
        }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Override failed.");
      await onReload();
      setEditStatus("CONFIRMED");
      setFeedback(
        "Deposit manually marked as PAID. Confirmation & consultation-unlock emails sent."
      );
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : "Manual override failed."
      );
    } finally {
      setMarkingPaid(false);
    }
  };

  const activeConsultation = selectedBooking
    ? consultationMap.get(selectedBooking.id)
    : null;
  const activePayment = selectedBooking
    ? paymentMap.get(selectedBooking.id)
    : null;
  const activeAssessment =
    selectedBooking && selectedBooking.assessment_id
      ? assessmentMap.get(selectedBooking.assessment_id)
      : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                statusFilter === st
                  ? "bg-gold text-obsidian"
                  : "border border-white/10 bg-surface text-stone hover:text-ivory"
              }`}
            >
              {st.replace("_", " ")}
            </button>
          ))}
        </div>
        <span className="font-mono text-xs text-stone">
          {filteredBookings.length} booking(s)
        </span>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-white/10 bg-surface">
        <table className="min-w-full divide-y divide-white/10 text-left text-xs">
          <thead className="bg-obsidian/60 text-[11px] uppercase tracking-wider text-stone">
            <tr>
              <th className="px-4 py-3.5">Reference</th>
              <th className="px-4 py-3.5">Client</th>
              <th className="px-4 py-3.5">Package & Artist</th>
              <th className="px-4 py-3.5">Locked Date</th>
              <th className="px-4 py-3.5">Consultation (COT)</th>
              <th className="px-4 py-3.5">Deposit (USD / COP)</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-4 py-3.5 text-right">Manage</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {filteredBookings.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-stone">
                  No bookings match this filter.
                </td>
              </tr>
            ) : (
              filteredBookings.map((b) => {
                const pkg = packageMap.get(b.package_id);
                const artist = b.artist_id ? artistMap.get(b.artist_id) : null;
                const consult = consultationMap.get(b.id);
                return (
                  <tr key={b.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3.5 font-mono font-semibold text-gold">
                      {b.reference_code}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-ivory">
                        {b.client_name}
                      </div>
                      <div className="text-stone">{b.client_email}</div>
                      <div className="text-[11px] text-stone/80">
                        {b.client_location}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="text-ivory">{pkg?.name || "—"}</div>
                      <div className="text-stone">
                        {artist?.name || "Studio Best Match"}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-medium text-ivory">
                      {b.start_date}
                    </td>
                    <td className="px-4 py-3.5 text-stone">
                      {consult ? (
                        <span className="text-emerald-300">
                          {new Intl.DateTimeFormat("en-US", {
                            timeZone: "America/Bogota",
                            dateStyle: "short",
                            timeStyle: "short",
                          }).format(new Date(consult.scheduled_start_utc))}{" "}
                          COT
                        </span>
                      ) : (
                        "Not scheduled"
                      )}
                    </td>
                    <td className="px-4 py-3.5 font-mono">
                      <div className="text-ivory">
                        {formatUsd(Number(b.deposit_amount_usd))}
                      </div>
                      <div className="text-[11px] text-stone">
                        {formatCopFromCents(Number(b.deposit_amount_cop_cents))}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          b.status === "CONFIRMED" || b.status === "COMPLETED"
                            ? "bg-emerald-500/15 text-emerald-300"
                            : b.status === "PAYMENT_FAILED" ||
                                b.status === "CANCELLED"
                              ? "bg-red-500/15 text-red-300"
                              : "bg-amber-500/15 text-amber-300"
                        }`}
                      >
                        {b.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => openModal(b)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-ivory hover:border-gold"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Inspect
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Booking Detail Modal */}
      {selectedBooking && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setSelectedBooking(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-white/15 bg-surface p-6 sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-white/10 pb-4">
              <div>
                <p className="font-mono text-xs text-gold">
                  {selectedBooking.reference_code}
                </p>
                <h3 className="mt-1 font-serif text-2xl font-semibold text-ivory">
                  {selectedBooking.client_name}
                </h3>
                <p className="text-xs text-stone">
                  {selectedBooking.client_email} · {selectedBooking.client_phone}{" "}
                  · {selectedBooking.client_location}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                className="rounded-lg border border-white/10 p-2 text-stone hover:text-ivory"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {feedback && (
              <div className="mt-4 rounded-lg border border-gold/40 bg-gold/10 px-4 py-2.5 text-xs text-gold-light">
                {feedback}
              </div>
            )}

            <div className="mt-5 grid gap-4 sm:grid-cols-2 text-xs">
              <div className="rounded-xl border border-white/10 bg-obsidian p-4 space-y-1.5">
                <p className="font-semibold text-gold">Financials & Wompi</p>
                <p>
                  Package:{" "}
                  {packageMap.get(selectedBooking.package_id)?.name || "—"} (
                  {formatUsd(Number(selectedBooking.package_price_usd))})
                </p>
                <p>
                  Add-Ons:{" "}
                  {(selectedBooking.addon_ids || [])
                    .map((id) => addonMap.get(id)?.name)
                    .filter(Boolean)
                    .join(", ") || "None"}
                </p>
                <p>
                  25% Deposit:{" "}
                  {formatUsd(Number(selectedBooking.deposit_amount_usd))} /{" "}
                  {formatCopFromCents(
                    Number(selectedBooking.deposit_amount_cop_cents)
                  )}
                </p>
                <p>
                  Balance Due at Studio:{" "}
                  {formatUsd(Number(selectedBooking.balance_due_usd))}
                </p>
                <p>
                  Wompi Tx:{" "}
                  <span className="font-mono">
                    {activePayment?.wompi_transaction_id || "None yet"}
                  </span>{" "}
                  ({activePayment?.payment_method_type || "—"})
                </p>
              </div>

              <div className="rounded-xl border border-white/10 bg-obsidian p-4 space-y-1.5">
                <p className="font-semibold text-gold">
                  Policy Audit & Schedule
                </p>
                <p>
                  Locked Tattoo Start:{" "}
                  {formatDateReadable(selectedBooking.start_date)}
                </p>
                <p>
                  Policy Version: {selectedBooking.policy_version} (Accepted{" "}
                  {new Date(selectedBooking.policy_accepted_at).toLocaleString()}
                  )
                </p>
                <p>Client IP: {selectedBooking.client_ip || "—"}</p>
                <p>
                  Consultation:{" "}
                  {activeConsultation
                    ? `${new Intl.DateTimeFormat("en-US", {
                        timeZone: "America/Bogota",
                        dateStyle: "medium",
                        timeStyle: "short",
                      }).format(
                        new Date(activeConsultation.scheduled_start_utc)
                      )} COT`
                    : "Not scheduled yet"}
                </p>
              </div>
            </div>

            {activeAssessment && (
              <div className="mt-4 rounded-xl border border-white/10 bg-obsidian p-4 text-xs">
                <p className="font-semibold text-gold">
                  Linked Artist Assessment ({activeAssessment.placement},{" "}
                  {activeAssessment.size_estimate})
                </p>
                <p className="mt-1 text-stone">
                  {activeAssessment.idea_description}
                </p>
                {activeAssessment.signed_reference_urls.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {activeAssessment.signed_reference_urls.map((url, idx) => (
                      <a
                        key={idx}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-md border border-gold/40 bg-surface px-3 py-1 text-[11px] text-gold hover:bg-gold/10"
                      >
                        View Reference #{idx + 1}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Editable Fields */}
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-ivory">
                  Booking Status
                </label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as BookingStatus)}
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-obsidian px-3 py-2 text-xs text-ivory"
                >
                  {STATUS_FILTERS.filter((s) => s !== "ALL").map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-ivory">
                  Tattoo Start Date
                </label>
                <input
                  type="date"
                  value={editStartDate}
                  onChange={(e) => setEditStartDate(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-obsidian px-3 py-2 text-xs text-ivory"
                />
              </div>
            </div>

            {activeConsultation && (
              <div className="mt-4">
                <label className="block text-xs font-medium text-ivory">
                  Consultation Meeting URL
                </label>
                <input
                  type="url"
                  value={editMeetingUrl}
                  onChange={(e) => setEditMeetingUrl(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-obsidian px-3 py-2 text-xs text-ivory"
                />
              </div>
            )}

            <div className="mt-4">
              <label className="block text-xs font-medium text-ivory">
                Internal Coordinator Notes
              </label>
              <textarea
                rows={3}
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-obsidian px-3 py-2 text-xs text-ivory"
              />
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
              {(selectedBooking.status === "PENDING_PAYMENT" ||
                selectedBooking.status === "PAYMENT_FAILED") && (
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    placeholder="Optional wire/cash note"
                    value={overrideNote}
                    onChange={(e) => setOverrideNote(e.target.value)}
                    className="rounded-lg border border-white/15 bg-obsidian px-3 py-2 text-xs text-ivory"
                  />
                  <button
                    type="button"
                    disabled={markingPaid}
                    onClick={handleManualOverridePaid}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-600/20 px-4 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-600/30 disabled:opacity-50"
                  >
                    {markingPaid ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    )}
                    Mark Deposit Paid (Override)
                  </button>
                </div>
              )}

              <button
                type="button"
                disabled={saving}
                onClick={handleSaveChanges}
                className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-gold px-5 py-2.5 text-xs font-semibold text-obsidian hover:bg-gold-light disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
