"use client";

import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { TATTOO_STYLES } from "@/lib/constants";
import type { Artist } from "@/types/database";

interface ContactSectionProps {
  artists: Artist[];
}

export function ContactSection({ artists }: ContactSectionProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [location, setLocation] = useState("");
  const [preferredStyle, setPreferredStyle] = useState("");
  const [preferredMonth, setPreferredMonth] = useState("");
  const [requestedDate, setRequestedDate] = useState<string | null>(null);
  const [requestedArtistId, setRequestedArtistId] = useState<string | null>(
    null
  );
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const dateParam = params.get("date");
    const artistParam = params.get("artist");
    if (dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
      setRequestedDate(dateParam);
      const artistObj = artists.find((a) => a.id === artistParam);
      if (artistParam && artistObj) {
        setRequestedArtistId(artistParam);
        setMessage(
          `Hi TravelTattoo team, I saw ${dateParam} is currently booked for ${artistObj.name}. Could you let me know which equally talented resident specialists are available around that date?`
        );
      } else {
        setMessage(
          `Hi TravelTattoo team, I am interested in checking alternative artist openings around ${dateParam}.`
        );
      }
    }
  }, [artists]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          location,
          preferredStyle,
          preferredMonth,
          requestedDate,
          requestedArtistId,
          message,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to send inquiry.");
      }

      setSubmitted(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to submit inquiry."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="contact" className="border-b border-white/10 bg-obsidian py-20">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-gold">
            Pre-Booking Concierge
          </p>
          <h2 className="mt-3 font-serif text-3xl font-semibold text-ivory sm:text-4xl">
            Questions Before You Reserve?
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-stone">
            Have general questions before reserving? Ask our coordinators below.{" "}
            <strong className="text-ivory">
              Custom design consultations and date holds unlock after your 25%
              deposit.
            </strong>
          </p>
        </div>

        <div className="mt-10 rounded-2xl border border-white/10 bg-surface p-6 sm:p-8">
          {submitted ? (
            <div className="py-8 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
              <h3 className="mt-4 font-serif text-2xl text-ivory">
                Inquiry Received
              </h3>
              <p className="mt-2 text-sm text-stone">
                A TravelTattoo Bogotá coordinator will respond to{" "}
                <strong className="text-ivory">{email}</strong> within 24 hours.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setMessage("");
                }}
                className="mt-6 rounded-lg border border-white/15 px-4 py-2 text-xs font-semibold text-ivory hover:border-gold"
              >
                Send Another Inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-200">
                  {error}
                </div>
              )}

              {requestedDate && (
                <div className="rounded-lg border border-gold/30 bg-gold/10 px-4 py-2.5 text-xs text-gold-light">
                  Availability Inquiry pre-filled for requested date:{" "}
                  <strong className="font-mono">{requestedDate}</strong>
                </div>
              )}

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-ivory">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Jordan Taylor"
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-obsidian px-4 py-2.5 text-sm text-ivory focus:border-gold focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ivory">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="jordan@example.com"
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-obsidian px-4 py-2.5 text-sm text-ivory focus:border-gold focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-ivory">
                    City / Country *
                  </label>
                  <input
                    type="text"
                    required
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Toronto, Canada"
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-obsidian px-4 py-2.5 text-sm text-ivory focus:border-gold focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ivory">
                    Preferred Style
                  </label>
                  <select
                    value={preferredStyle}
                    onChange={(e) => setPreferredStyle(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-obsidian px-4 py-2.5 text-sm text-ivory focus:border-gold focus:outline-none"
                  >
                    <option value="">Any / Undecided</option>
                    {TATTOO_STYLES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-ivory">
                    Preferred Travel Month
                  </label>
                  <input
                    type="text"
                    value={preferredMonth}
                    onChange={(e) => setPreferredMonth(e.target.value)}
                    placeholder="e.g., March 2027"
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-obsidian px-4 py-2.5 text-sm text-ivory focus:border-gold focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-ivory">
                  Message *
                </label>
                <textarea
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Ask about artist availability, Bogotá neighborhoods, hotel options, or travel logistics..."
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-obsidian px-4 py-2.5 text-sm text-ivory focus:border-gold focus:outline-none"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-lg bg-gold px-6 py-3 text-xs font-semibold text-obsidian transition hover:bg-gold-light disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      Send Concierge Inquiry
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
