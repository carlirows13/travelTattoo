"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Calendar,
  CheckCircle2,
  Loader2,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import {
  PLACEMENT_OPTIONS,
  SIZE_ESTIMATE_OPTIONS,
  TATTOO_STYLES,
} from "@/lib/constants";
import type { Artist } from "@/types/database";

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Idea & Style Submission",
    body: "Share your preferred style, placement, size, and optional visual inspiration.",
  },
  {
    step: "02",
    title: "Curated Artist Matching",
    body: "Instant recommendation matched strictly to your questionnaire answers and scope.",
  },
  {
    step: "03",
    title: "Lock Your Start Date",
    body: "Verify live studio calendar openings and lock your artist with a 25% deposit.",
  },
  {
    step: "04",
    title: "Design Call & Itinerary",
    body: "Unlock your Virtual Design Consultation & tailored Bogotá weekend itinerary.",
  },
];

interface AssessmentResult {
  assessmentId: string;
  matchedArtist: Artist;
  matchReason: string;
}

export function AssessmentSection() {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedStyles, setSelectedStyles] = useState<string[]>(["Realism"]);
  const [placement, setPlacement] = useState<string>(PLACEMENT_OPTIONS[0]);
  const [sizeEstimate, setSizeEstimate] = useState<string>("large");
  const [ideaDescription, setIdeaDescription] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AssessmentResult | null>(null);

  const toggleStyle = (style: string) => {
    setSelectedStyles((prev) => {
      if (prev.includes(style)) {
        return prev.length > 1 ? prev.filter((s) => s !== style) : prev;
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), style];
      }
      return [...prev, style];
    });
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const incoming = Array.from(e.target.files || []);
    setError(null);
    const merged = [...files, ...incoming].slice(0, 4);
    for (const f of merged) {
      if (f.size > 5 * 1024 * 1024) {
        setError(`"${f.name}" exceeds the 5MB limit per image.`);
        return;
      }
    }
    setFiles(merged);
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (ideaDescription.trim().length < 10) {
      setError("Please describe your concept (at least 10 characters).");
      setStep(3);
      return;
    }

    if (!clientName.trim() || !clientEmail.trim()) {
      setError("Please enter your name and email address.");
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("clientName", clientName.trim());
      formData.append("clientEmail", clientEmail.trim());
      formData.append("selectedStyles", JSON.stringify(selectedStyles));
      formData.append("placement", placement);
      formData.append("sizeEstimate", sizeEstimate);
      formData.append("ideaDescription", ideaDescription.trim());
      for (const file of files) {
        formData.append("references", file);
      }

      const res = await fetch("/api/assessments", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to complete assessment.");
      }

      setResult(data as AssessmentResult);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to submit assessment."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="how-it-works"
      className="border-b border-white/10 bg-surface/50 py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-gold">
            The Artist-Matching Process
          </p>
          <h2 className="mt-3 font-serif text-3xl font-semibold text-ivory sm:text-4xl">
            From Concept to Locked Bogotá Start Date in 4 Steps
          </h2>
        </div>

        {/* 4-Step Visual Workflow */}
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {WORKFLOW_STEPS.map((item) => (
            <div
              key={item.step}
              className="rounded-xl border border-white/10 bg-obsidian/70 p-5"
            >
              <span className="font-mono text-xs font-semibold text-gold">
                STEP {item.step}
              </span>
              <h3 className="mt-2 font-serif text-lg font-semibold text-ivory">
                {item.title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-stone">
                {item.body}
              </p>
            </div>
          ))}
        </div>

        {/* Interactive Multi-Step Assessment Tool */}
        <div className="mt-12 rounded-2xl border border-gold/30 bg-obsidian p-6 sm:p-8 lg:p-10">
          {result ? (
            <div className="grid items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <div className="relative aspect-[4/4.5] overflow-hidden rounded-2xl border border-gold/40 bg-surface">
                  {result.matchedArtist.avatar_url ? (
                    <Image
                      src={result.matchedArtist.avatar_url}
                      alt={result.matchedArtist.name}
                      fill
                      sizes="(max-width: 1024px) 100vw, 35vw"
                      className="object-cover"
                    />
                  ) : null}
                  <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-transparent to-transparent" />
                  <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-gold px-3 py-1 text-xs font-semibold text-obsidian">
                    <Sparkles className="h-3.5 w-3.5" />
                    Recommended Artist Match
                  </span>
                </div>
              </div>

              <div className="lg:col-span-7">
                <div className="inline-flex items-center gap-2 text-xs font-medium text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" />
                  Assessment Saved · Concierge Notified
                </div>

                <h3 className="mt-2 font-serif text-3xl font-semibold text-ivory">
                  {result.matchedArtist.name}
                </h3>
                <p className="text-sm text-gold">
                  {result.matchedArtist.role_title}
                </p>

                <p className="mt-4 rounded-xl border border-gold/25 bg-surface p-4 text-sm text-ivory">
                  {result.matchReason}
                </p>

                <p className="mt-4 text-sm leading-relaxed text-stone">
                  {result.matchedArtist.bio}
                </p>

                {result.matchedArtist.awards.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {result.matchedArtist.awards.slice(0, 3).map((award) => (
                      <span
                        key={award}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-surface px-3 py-1 text-xs text-ivory/90"
                      >
                        <Award className="h-3.5 w-3.5 text-gold" />
                        {award}
                      </span>
                    ))}
                  </div>
                )}

                {result.matchedArtist.portfolio_urls.length > 0 && (
                  <div className="mt-5 grid grid-cols-3 gap-3">
                    {result.matchedArtist.portfolio_urls
                      .slice(0, 3)
                      .map((url, idx) => (
                        <div
                          key={`${url}-${idx}`}
                          className="relative aspect-square overflow-hidden rounded-lg border border-white/10"
                        >
                          <Image
                            src={url}
                            alt={`${result.matchedArtist.name} work ${idx + 1}`}
                            fill
                            sizes="180px"
                            className="object-cover"
                          />
                        </div>
                      ))}
                  </div>
                )}

                <div className="mt-7 flex flex-wrap items-center gap-4">
                  <Link
                    href={`/book?artist=${result.matchedArtist.id}&assessment=${result.assessmentId}`}
                    className="inline-flex items-center gap-2 rounded-lg bg-gold px-6 py-3 text-sm font-semibold text-obsidian transition hover:bg-gold-light"
                  >
                    <Calendar className="h-4 w-4" />
                    Check Availability with This Artist
                  </Link>

                  <button
                    type="button"
                    onClick={() => {
                      setResult(null);
                      setStep(1);
                    }}
                    className="rounded-lg border border-white/15 px-4 py-3 text-xs font-semibold text-stone hover:text-ivory"
                  >
                    Run Another Assessment
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
                    Interactive Artist-Matching Assessment
                  </p>
                  <h3 className="mt-1 font-serif text-2xl font-semibold text-ivory">
                    Discover Your Ideal Bogotá Specialist
                  </h3>
                </div>

                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setStep(num as 1 | 2 | 3 | 4)}
                      className={`h-8 w-8 rounded-full font-mono text-xs font-semibold transition ${
                        step === num
                          ? "bg-gold text-obsidian"
                          : step > num
                            ? "border border-gold/50 bg-gold/15 text-gold"
                            : "border border-white/15 bg-surface text-stone"
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>

              {error && (
                <div className="mt-5 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-200">
                  {error}
                </div>
              )}

              {/* Step 1: Style */}
              {step === 1 && (
                <div className="mt-6">
                  <label className="block text-sm font-medium text-ivory">
                    Step 1 — Select up to 3 Tattoo Styles (first selected is
                    your primary style)
                  </label>
                  <div className="mt-4 flex flex-wrap gap-2.5">
                    {TATTOO_STYLES.map((style) => {
                      const active = selectedStyles.includes(style);
                      return (
                        <button
                          key={style}
                          type="button"
                          onClick={() => toggleStyle(style)}
                          className={`rounded-lg px-4 py-2.5 text-xs font-medium transition ${
                            active
                              ? "border border-gold bg-gold/20 text-gold-light"
                              : "border border-white/10 bg-surface text-stone hover:border-white/30 hover:text-ivory"
                          }`}
                        >
                          {style}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Step 2: Placement & Size */}
              {step === 2 && (
                <div className="mt-6 grid gap-6 md:grid-cols-2">
                  <div>
                    <label
                      htmlFor="assessment-placement"
                      className="block text-sm font-medium text-ivory"
                    >
                      Body Placement
                    </label>
                    <select
                      id="assessment-placement"
                      value={placement}
                      onChange={(e) => setPlacement(e.target.value)}
                      className="mt-2 w-full rounded-lg border border-white/15 bg-surface px-4 py-3 text-sm text-ivory focus:border-gold focus:outline-none"
                    >
                      {PLACEMENT_OPTIONS.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-ivory">
                      Approximate Scope / Size
                    </label>
                    <div className="mt-2 space-y-2">
                      {SIZE_ESTIMATE_OPTIONS.map((opt) => (
                        <label
                          key={opt.value}
                          className={`flex cursor-pointer items-center gap-3 rounded-lg border px-4 py-2.5 text-xs transition ${
                            sizeEstimate === opt.value
                              ? "border-gold bg-gold/10 text-ivory"
                              : "border-white/10 bg-surface text-stone"
                          }`}
                        >
                          <input
                            type="radio"
                            name="sizeEstimate"
                            value={opt.value}
                            checked={sizeEstimate === opt.value}
                            onChange={(e) => setSizeEstimate(e.target.value)}
                            className="accent-[#C8A25A]"
                          />
                          {opt.label}
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Step 3: Concept + Optional Reference Upload */}
              {step === 3 && (
                <div className="mt-6 space-y-6">
                  <div>
                    <label
                      htmlFor="assessment-idea"
                      className="block text-sm font-medium text-ivory"
                    >
                      Describe Your Concept & Vision
                    </label>
                    <textarea
                      id="assessment-idea"
                      rows={4}
                      value={ideaDescription}
                      onChange={(e) => setIdeaDescription(e.target.value)}
                      placeholder="Describe subjects, mood, symbolism, black & grey vs color, and any cover-up or scarring considerations..."
                      className="mt-2 w-full rounded-lg border border-white/15 bg-surface px-4 py-3 text-sm text-ivory placeholder:text-stone/60 focus:border-gold focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-ivory">
                      Optional Reference Images (Up to 4 images, max 5MB each)
                    </label>
                    <p className="mt-1 text-xs text-stone">
                      Our deterministic matcher pairs you based on your style
                      and placement answers; your uploaded references are shared
                      privately with your matched artist for consultation prep.
                    </p>

                    <label className="mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-white/20 bg-surface/70 px-4 py-6 text-xs text-stone transition hover:border-gold/50 hover:text-ivory">
                      <Upload className="h-4 w-4 text-gold" />
                      <span>
                        Click to attach JPG, PNG, or WebP ({files.length}/4
                        selected)
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        multiple
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </label>

                    {files.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {files.map((file, idx) => (
                          <div
                            key={`${file.name}-${idx}`}
                            className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-surface px-3 py-1.5 text-xs text-ivory"
                          >
                            <span className="max-w-[180px] truncate">
                              {file.name}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeFile(idx)}
                              aria-label="Remove reference"
                              className="text-stone hover:text-red-400"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Step 4: Name & Email */}
              {step === 4 && (
                <div className="mt-6 grid gap-6 md:grid-cols-2">
                  <div>
                    <label
                      htmlFor="assessment-name"
                      className="block text-sm font-medium text-ivory"
                    >
                      Your Full Name
                    </label>
                    <input
                      id="assessment-name"
                      type="text"
                      required
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder="Alex Mercer"
                      className="mt-2 w-full rounded-lg border border-white/15 bg-surface px-4 py-3 text-sm text-ivory placeholder:text-stone/60 focus:border-gold focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="assessment-email"
                      className="block text-sm font-medium text-ivory"
                    >
                      Email Address
                    </label>
                    <input
                      id="assessment-email"
                      type="email"
                      required
                      value={clientEmail}
                      onChange={(e) => setClientEmail(e.target.value)}
                      placeholder="alex@example.com"
                      className="mt-2 w-full rounded-lg border border-white/15 bg-surface px-4 py-3 text-sm text-ivory placeholder:text-stone/60 focus:border-gold focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {/* Navigation Controls */}
              <div className="mt-8 flex items-center justify-between border-t border-white/10 pt-6">
                <button
                  type="button"
                  disabled={step === 1}
                  onClick={() =>
                    setStep((prev) => Math.max(1, prev - 1) as 1 | 2 | 3 | 4)
                  }
                  className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-4 py-2.5 text-xs font-semibold text-stone transition hover:text-ivory disabled:opacity-40"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back
                </button>

                {step < 4 ? (
                  <button
                    type="button"
                    onClick={() =>
                      setStep((prev) => Math.min(4, prev + 1) as 1 | 2 | 3 | 4)
                    }
                    className="inline-flex items-center gap-2 rounded-lg bg-gold px-5 py-2.5 text-xs font-semibold text-obsidian transition hover:bg-gold-light"
                  >
                    Continue
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 rounded-lg bg-gold px-6 py-3 text-xs font-semibold text-obsidian transition hover:bg-gold-light disabled:opacity-60"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Matching Artist...
                      </>
                    ) : (
                      <>
                        Reveal My Recommended Artist
                        <Sparkles className="h-4 w-4" />
                      </>
                    )}
                  </button>
                )}
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
