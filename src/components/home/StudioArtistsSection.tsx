"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Award,
  Building2,
  Calendar,
  Languages,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import type { Artist } from "@/types/database";

interface StudioArtistsSectionProps {
  artists: Artist[];
}

export function StudioArtistsSection({ artists }: StudioArtistsSectionProps) {
  const [selectedStyle, setSelectedStyle] = useState<string>("All");
  const [activeArtist, setActiveArtist] = useState<Artist | null>(null);

  const owner = useMemo(
    () => artists.find((a) => a.is_owner) || artists[0] || null,
    [artists]
  );

  const availableStyles = useMemo(() => {
    const set = new Set<string>();
    for (const artist of artists) {
      for (const s of artist.styles) {
        set.add(s);
      }
    }
    return ["All", ...Array.from(set)];
  }, [artists]);

  const filteredArtists = useMemo(() => {
    if (selectedStyle === "All") return artists;
    return artists.filter((a) => a.styles.includes(selectedStyle));
  }, [artists, selectedStyle]);

  return (
    <section id="the-studio" className="border-b border-white/10 bg-obsidian py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-gold">
              The Flagship Multi-Story Studio
            </p>
            <h2 className="mt-3 font-serif text-3xl font-semibold text-ivory sm:text-4xl">
              Led by Cinturia & 9 Resident Specialists
            </h2>
            <p className="mt-4 text-base text-stone">
              Our multi-story Bogotá studio combines museum-grade gallery calm
              with clinical sterilization protocols, private VIP suites, and
              bilingual English-speaking coordinators.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl border border-white/10 bg-surface p-3.5">
              <ShieldCheck className="h-4 w-4 text-gold" />
              <p className="mt-2 font-semibold text-ivory">Medical Sterile</p>
              <p className="text-stone">Single-use & autoclave</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-surface p-3.5">
              <Languages className="h-4 w-4 text-gold" />
              <p className="mt-2 font-semibold text-ivory">Bilingual Staff</p>
              <p className="text-stone">Fluent English hosts</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-surface p-3.5">
              <Building2 className="h-4 w-4 text-gold" />
              <p className="mt-2 font-semibold text-ivory">Multi-Story</p>
              <p className="text-stone">Private recovery suites</p>
            </div>
          </div>
        </div>

        {/* Founder Spotlight */}
        {owner && (
          <div className="mt-12 grid items-center gap-8 rounded-2xl border border-gold/30 bg-gradient-to-r from-surface via-elevated to-surface p-6 sm:p-8 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <div className="relative aspect-[4/5] overflow-hidden rounded-xl border border-white/10 bg-obsidian">
                {owner.avatar_url ? (
                  <Image
                    src={owner.avatar_url}
                    alt={owner.name}
                    fill
                    sizes="(max-width: 1024px) 100vw, 30vw"
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-stone">
                    Studio Founder
                  </div>
                )}
              </div>
            </div>
            <div className="lg:col-span-8">
              <div className="inline-flex items-center gap-2 rounded-full bg-gold/15 px-3 py-1 text-xs font-semibold text-gold">
                <Sparkles className="h-3.5 w-3.5" />
                Studio Founder & Lead Director
              </div>
              <h3 className="mt-3 font-serif text-3xl font-semibold text-ivory">
                {owner.name}
              </h3>
              <p className="text-sm text-gold-light">{owner.role_title}</p>
              <p className="mt-4 text-sm leading-relaxed text-stone sm:text-base">
                {owner.bio}
              </p>

              {owner.awards.length > 0 && (
                <div className="mt-5 flex flex-wrap gap-2">
                  {owner.awards.map((award) => (
                    <span
                      key={award}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-gold/25 bg-obsidian/70 px-3 py-1.5 text-xs text-ivory"
                    >
                      <Award className="h-3.5 w-3.5 text-gold" />
                      {award}
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setActiveArtist(owner)}
                  className="rounded-lg border border-white/20 bg-obsidian px-4 py-2.5 text-xs font-semibold text-ivory transition hover:border-gold hover:text-gold"
                >
                  View Cinturia&apos;s Portfolio
                </button>
                <Link
                  href={`/book?artist=${owner.id}`}
                  className="inline-flex items-center gap-2 rounded-lg bg-gold px-5 py-2.5 text-xs font-semibold text-obsidian transition hover:bg-gold-light"
                >
                  <Calendar className="h-3.5 w-3.5" />
                  Check Availability with {owner.name}
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Style Filters */}
        <div className="mt-12 flex flex-wrap items-center gap-2">
          {availableStyles.map((style) => (
            <button
              key={style}
              type="button"
              onClick={() => setSelectedStyle(style)}
              className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
                selectedStyle === style
                  ? "bg-gold text-obsidian"
                  : "border border-white/10 bg-surface text-stone hover:border-gold/40 hover:text-ivory"
              }`}
            >
              {style}
            </button>
          ))}
        </div>

        {/* Artist Grid */}
        {filteredArtists.length === 0 ? (
          <div className="mt-8 rounded-xl border border-white/10 bg-surface p-8 text-center text-sm text-stone">
            No artists found for this filter yet.
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredArtists.map((artist) => (
              <div
                key={artist.id}
                onClick={() => setActiveArtist(artist)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setActiveArtist(artist);
                  }
                }}
                className="group cursor-pointer overflow-hidden rounded-2xl border border-white/10 bg-surface transition hover:border-gold/50"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-obsidian">
                  {artist.avatar_url ? (
                    <Image
                      src={artist.avatar_url}
                      alt={artist.name}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover transition duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-stone">
                      {artist.name}
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-surface via-transparent to-transparent" />
                  {artist.is_owner && (
                    <span className="absolute left-3 top-3 rounded-full bg-gold px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-obsidian">
                      Studio Founder
                    </span>
                  )}
                </div>

                <div className="p-5">
                  <h3 className="font-serif text-xl font-semibold text-ivory group-hover:text-gold">
                    {artist.name}
                  </h3>
                  <p className="text-xs text-stone">{artist.role_title}</p>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {artist.styles.map((style) => (
                      <span
                        key={style}
                        className="rounded-md border border-white/10 bg-obsidian px-2 py-0.5 text-[11px] text-ivory/90"
                      >
                        {style}
                      </span>
                    ))}
                  </div>

                  {artist.awards.length > 0 && (
                    <p className="mt-3 flex items-center gap-1.5 text-xs text-gold">
                      <Award className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{artist.awards[0]}</span>
                    </p>
                  )}

                  <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-stone">
                    {artist.bio}
                  </p>

                  <p className="mt-4 text-xs font-semibold text-gold">
                    View Portfolio & Bio →
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Portfolio Modal */}
      {activeArtist && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setActiveArtist(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-white/15 bg-surface p-6 sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-gold">
                  {activeArtist.role_title}
                </p>
                <h3 className="mt-1 font-serif text-3xl font-semibold text-ivory">
                  {activeArtist.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveArtist(null)}
                aria-label="Close modal"
                className="rounded-lg border border-white/10 p-2 text-stone hover:text-ivory"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {activeArtist.styles.map((s) => (
                <span
                  key={s}
                  className="rounded-full border border-gold/30 bg-gold/10 px-3 py-1 text-xs text-gold"
                >
                  {s}
                </span>
              ))}
            </div>

            <p className="mt-4 text-sm leading-relaxed text-stone">
              {activeArtist.bio}
            </p>

            {activeArtist.awards.length > 0 && (
              <div className="mt-5 rounded-xl border border-white/10 bg-obsidian p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-gold">
                  Competition Honors & Recognition
                </p>
                <ul className="mt-2 space-y-1.5 text-xs text-ivory/90">
                  {activeArtist.awards.map((award) => (
                    <li key={award} className="flex items-center gap-2">
                      <Award className="h-3.5 w-3.5 shrink-0 text-gold" />
                      {award}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-stone">
                Selected Portfolio Works
              </p>
              <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
                {(activeArtist.portfolio_urls.length > 0
                  ? activeArtist.portfolio_urls
                  : [activeArtist.avatar_url]
                )
                  .filter(Boolean)
                  .map((url, idx) => (
                    <div
                      key={`${url}-${idx}`}
                      className="relative aspect-square overflow-hidden rounded-xl border border-white/10 bg-obsidian"
                    >
                      <Image
                        src={url}
                        alt={`${activeArtist.name} portfolio work ${idx + 1}`}
                        fill
                        sizes="(max-width: 640px) 100vw, 240px"
                        className="object-cover"
                      />
                    </div>
                  ))}
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-end gap-3 border-t border-white/10 pt-5">
              <button
                type="button"
                onClick={() => setActiveArtist(null)}
                className="rounded-lg border border-white/15 px-4 py-2.5 text-xs font-semibold text-stone hover:text-ivory"
              >
                Close
              </button>
              <Link
                href={`/book?artist=${activeArtist.id}`}
                className="inline-flex items-center gap-2 rounded-lg bg-gold px-5 py-2.5 text-xs font-semibold text-obsidian hover:bg-gold-light"
              >
                <Calendar className="h-4 w-4" />
                Check Availability with {activeArtist.name}
              </Link>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
