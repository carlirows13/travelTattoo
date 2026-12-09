import Link from "next/link";
import { Calendar, Check, Compass, Plane } from "lucide-react";
import { formatUsd } from "@/lib/utils";
import type { Package } from "@/types/database";

interface PackagesSectionProps {
  packages: Package[];
}

export function PackagesSection({ packages }: PackagesSectionProps) {
  return (
    <section id="packages" className="border-b border-white/10 bg-obsidian py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-gold">
              Curated Weekend Packages
            </p>
            <h2 className="mt-3 font-serif text-3xl font-semibold text-ivory sm:text-4xl">
              Lock Your Tattoo Start Date. Everything Else Follows.
            </h2>
            <p className="mt-4 text-base text-stone">
              All curated Bogotá experiences—Monserrate cable car, La Candelaria
              walking tour, Colombian specialty coffee tasting, and top local
              gastronomy—are thoughtfully scheduled around tattoo healing and
              physical comfort.
            </p>
          </div>

          <div className="inline-flex items-center gap-2.5 rounded-xl border border-gold/30 bg-surface px-4 py-3 text-xs text-ivory">
            <Plane className="h-4 w-4 shrink-0 text-gold" />
            <span>
              <strong>Transparent Airfare Policy:</strong> Round-trip flight
              tickets are not included.
            </span>
          </div>
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-3">
          {packages.map((pkg) => (
            <div
              key={pkg.id}
              className={`flex flex-col justify-between rounded-2xl border p-7 transition ${
                pkg.is_featured
                  ? "border-gold/60 bg-gradient-to-b from-elevated to-surface shadow-2xl"
                  : "border-white/10 bg-surface"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs uppercase tracking-wider text-gold">
                    {pkg.nights} Nights · Bogotá
                  </span>
                  {pkg.is_featured && (
                    <span className="rounded-full bg-gold px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-obsidian">
                      Most Popular
                    </span>
                  )}
                </div>

                <h3 className="mt-3 font-serif text-2xl font-semibold text-ivory">
                  {pkg.name}
                </h3>
                <p className="mt-1 text-xs text-stone">{pkg.tagline}</p>

                <div className="mt-5 border-y border-white/10 py-4">
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-3xl font-semibold text-ivory">
                      {formatUsd(Number(pkg.price_usd))}
                    </span>
                    <span className="text-xs text-stone">
                      USD (placeholder rate)
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-gold">
                    25% deposit ({formatUsd(Number(pkg.price_usd) * 0.25)}) locks
                    your date
                  </p>
                </div>

                <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-ivory/90">
                  {pkg.session_scope}
                </p>

                <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-stone">
                  {pkg.inclusions.map((inc) => (
                    <li key={inc} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" />
                      <span>{inc}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-7 space-y-3 border-t border-white/10 pt-5">
                <div className="flex items-center gap-2 text-[11px] text-stone">
                  <Compass className="h-3.5 w-3.5 shrink-0 text-gold" />
                  <span>
                    Activities timed around healing · Airfare not included
                  </span>
                </div>
                <Link
                  href={`/book?package=${pkg.slug}`}
                  className={`flex w-full items-center justify-center gap-2 rounded-lg px-5 py-3 text-xs font-semibold transition ${
                    pkg.is_featured
                      ? "bg-gold text-obsidian hover:bg-gold-light"
                      : "border border-gold/50 bg-obsidian text-gold hover:bg-gold hover:text-obsidian"
                  }`}
                >
                  <Calendar className="h-4 w-4" />
                  Check Availability & Reserve
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
