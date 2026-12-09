import { Check, Plane, X } from "lucide-react";

export function PriceComparisonSection() {
  return (
    <section
      id="why-bogota"
      className="border-b border-white/10 bg-surface/60 py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-gold">
            Why Bogotá & Why TravelTattoo
          </p>
          <h2 className="mt-3 font-serif text-3xl font-semibold text-ivory sm:text-4xl">
            Same Investment as North America. An Entire Curated Experience Included.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-stone">
            Bogotá is only a 4–6 hour direct flight from major US and Canadian
            hubs, sharing the Eastern Time Zone (EST) much of the year. Because
            Colombian studio overhead and boutique hospitality are dramatically
            more favorable than New York, Miami, Los Angeles, or Toronto, you get
            elite competition-grade tattooing plus a curated Andean weekend
            without paying double.
          </p>
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-2">
          {/* US / Canada card */}
          <div className="rounded-2xl border border-white/10 bg-obsidian/80 p-8">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-stone">
                Traditional Domestic Route
              </span>
              <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-stone">
                US / Canada Studio
              </span>
            </div>
            <h3 className="mt-4 font-serif text-2xl text-ivory">
              Typical Large Custom Tattoo Only
            </h3>
            <p className="mt-2 font-mono text-2xl font-medium text-ivory">
              $2,500 – $3,500+ USD
            </p>
            <p className="mt-1 text-xs text-stone">
              Hourly or day-rate tattoo session only (before tip & taxes)
            </p>

            <ul className="mt-6 space-y-3 border-t border-white/10 pt-6 text-sm text-stone">
              <li className="flex items-start gap-3">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-ivory/60" />
                <span>Custom tattoo session with a top domestic artist</span>
              </li>
              <li className="flex items-start gap-3">
                <X className="mt-0.5 h-4 w-4 shrink-0 text-red-400/80" />
                <span>No boutique hotel stay included</span>
              </li>
              <li className="flex items-start gap-3">
                <X className="mt-0.5 h-4 w-4 shrink-0 text-red-400/80" />
                <span>No private airport transfers or bilingual concierge</span>
              </li>
              <li className="flex items-start gap-3">
                <X className="mt-0.5 h-4 w-4 shrink-0 text-red-400/80" />
                <span>No curated cultural sightseeing or gastronomy</span>
              </li>
              <li className="flex items-start gap-3">
                <X className="mt-0.5 h-4 w-4 shrink-0 text-red-400/80" />
                <span>Often 6–12 month waitlists for award-winning studios</span>
              </li>
            </ul>
          </div>

          {/* TravelTattoo Bogotá card */}
          <div className="relative rounded-2xl border border-gold/50 bg-gradient-to-b from-elevated to-surface p-8 shadow-xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
                TravelTattoo All-In Experience
              </span>
              <span className="rounded-full bg-gold/15 px-3 py-1 text-xs font-medium text-gold">
                Best Value
              </span>
            </div>
            <h3 className="mt-4 font-serif text-2xl text-ivory">
              TravelTattoo Bogotá Weekend Package
            </h3>
            <p className="mt-2 font-mono text-2xl font-medium text-gold">
              $2,200 – $2,800 USD{" "}
              <span className="font-sans text-xs font-normal text-stone">
                (placeholder range)
              </span>
            </p>
            <p className="mt-1 text-xs text-stone">
              Lock your date with a 25% deposit · Remaining 75% due upon arrival
            </p>

            <ul className="mt-6 space-y-3 border-t border-white/10 pt-6 text-sm text-ivory/90">
              <li className="flex items-start gap-3">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <span>
                  Custom session with an award-winning resident specialist at
                  Cinturia&apos;s flagship studio
                </span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <span>3–4 nights in a vetted luxury Bogotá boutique hotel</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <span>Private VIP airport pickup/drop-off & studio transfers</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <span>
                  Medical-grade aftercare kit & healing-conscious Bogotá tours
                  (Monserrate, La Candelaria, specialty coffee)
                </span>
              </li>
              <li className="flex items-start gap-3 rounded-lg border border-white/10 bg-obsidian/60 p-3 text-xs text-stone">
                <Plane className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <span>
                  <strong className="text-ivory">Flights Excluded:</strong>{" "}
                  Round-trip airfare is not included because flight pricing is
                  dynamic. We lock your tattoo start date so you can book
                  flights with total certainty.
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
