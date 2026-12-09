"use client";

import { useState } from "react";
import type { AdminAssessmentWithUrls } from "@/components/admin/types";
import type { Artist, Inquiry, LeadStatus } from "@/types/database";

interface AssessmentsInquiriesTabProps {
  assessments: AdminAssessmentWithUrls[];
  inquiries: Inquiry[];
  artists: Artist[];
  onReload: () => Promise<void>;
}

const LEAD_STATUSES: LeadStatus[] = [
  "NEW",
  "CONTACTED",
  "CONVERTED",
  "ARCHIVED",
];

export function AssessmentsInquiriesTab({
  assessments,
  inquiries,
  artists,
  onReload,
}: AssessmentsInquiriesTabProps) {
  const [subTab, setSubTab] = useState<"assessments" | "inquiries">(
    "assessments"
  );
  const artistMap = new Map(artists.map((a) => [a.id, a.name]));

  const updateAssessmentStatus = async (id: string, status: LeadStatus) => {
    await fetch(`/api/admin/assessments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await onReload();
  };

  const updateInquiryStatus = async (id: string, status: LeadStatus) => {
    await fetch(`/api/admin/inquiries/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await onReload();
  };

  return (
    <div className="space-y-6">
      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => setSubTab("assessments")}
          className={`rounded-lg px-4 py-2 text-xs font-semibold ${
            subTab === "assessments"
              ? "bg-gold text-obsidian"
              : "border border-white/10 bg-surface text-stone"
          }`}
        >
          Artist Assessments ({assessments.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab("inquiries")}
          className={`rounded-lg px-4 py-2 text-xs font-semibold ${
            subTab === "inquiries"
              ? "bg-gold text-obsidian"
              : "border border-white/10 bg-surface text-stone"
          }`}
        >
          Pre-Booking Inquiries ({inquiries.length})
        </button>
      </div>

      {subTab === "assessments" ? (
        <div className="space-y-4">
          {assessments.length === 0 ? (
            <p className="rounded-xl border border-white/10 bg-surface p-8 text-center text-xs text-stone">
              No artist assessments submitted yet.
            </p>
          ) : (
            assessments.map((a) => (
              <div
                key={a.id}
                className="rounded-2xl border border-white/10 bg-surface p-5 text-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h3 className="font-serif text-lg font-semibold text-ivory">
                      {a.client_name}{" "}
                      <span className="font-sans text-xs font-normal text-stone">
                        ({a.client_email})
                      </span>
                    </h3>
                    <p className="mt-1 text-gold">
                      Matched Artist:{" "}
                      {a.matched_artist_id
                        ? artistMap.get(a.matched_artist_id) || "—"
                        : "—"}
                    </p>
                  </div>

                  <select
                    value={a.status}
                    onChange={(e) =>
                      updateAssessmentStatus(
                        a.id,
                        e.target.value as LeadStatus
                      )
                    }
                    className="rounded-lg border border-white/15 bg-obsidian px-3 py-1.5 text-ivory"
                  >
                    {LEAD_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {a.selected_styles.map((s) => (
                    <span
                      key={s}
                      className="rounded border border-white/10 bg-obsidian px-2 py-0.5 text-ivory"
                    >
                      {s}
                    </span>
                  ))}
                  <span className="rounded border border-white/10 bg-obsidian px-2 py-0.5 text-stone">
                    {a.placement} · {a.size_estimate}
                  </span>
                </div>

                <p className="mt-3 leading-relaxed text-stone">
                  {a.idea_description}
                </p>

                {a.signed_reference_urls.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-3">
                    {a.signed_reference_urls.map((url, idx) => (
                      <a
                        key={idx}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group relative block h-24 w-24 overflow-hidden rounded-lg border border-white/15 bg-obsidian"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={url}
                          alt={`Reference ${idx + 1}`}
                          className="h-full w-full object-cover transition group-hover:scale-105"
                        />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {inquiries.length === 0 ? (
            <p className="rounded-xl border border-white/10 bg-surface p-8 text-center text-xs text-stone">
              No pre-booking inquiries yet.
            </p>
          ) : (
            inquiries.map((inq) => (
              <div
                key={inq.id}
                className="rounded-2xl border border-white/10 bg-surface p-5 text-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h3 className="font-serif text-lg font-semibold text-ivory">
                      {inq.name}{" "}
                      <span className="font-sans text-xs font-normal text-stone">
                        ({inq.email} · {inq.location})
                      </span>
                    </h3>
                    <p className="mt-1 text-stone">
                      Style: {inq.preferred_style || "Any"} · Month:{" "}
                      {inq.preferred_month || "Flexible"}
                      {inq.requested_date
                        ? ` · Requested Date: ${inq.requested_date}`
                        : ""}
                      {inq.requested_artist_id
                        ? ` · Requested Artist: ${
                            artistMap.get(inq.requested_artist_id) || "—"
                          }`
                        : ""}
                    </p>
                  </div>

                  <select
                    value={inq.status}
                    onChange={(e) =>
                      updateInquiryStatus(
                        inq.id,
                        e.target.value as LeadStatus
                      )
                    }
                    className="rounded-lg border border-white/15 bg-obsidian px-3 py-1.5 text-ivory"
                  >
                    {LEAD_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <p className="mt-3 leading-relaxed text-ivory/90">
                  {inq.message}
                </p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
