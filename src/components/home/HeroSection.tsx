import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Award, Calendar, Plane, ShieldCheck } from "lucide-react";

export function HeroSection() {
  return (
    <section className="relative overflow-hidden border-b border-white/10 bg-obsidian">
      {/* Ambient gold glow */}
      <div className="pointer-events-none absolute -top-40 right-0 h-[520px] w-[520px] rounded-full bg-gold/10 blur-[140px]" />
      <div className="pointer-events-none absolute bottom-0 left-0 h-[360px] w-[360px] rounded-full bg-gold/5 blur-[120px]" />

      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-12 lg:px-8">
        <div className="lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/10 px-4 py-1.5 text-xs font-medium uppercase tracking-[0.2em] text-gold">
            <Award className="h-3.5 w-3.5" />
            US-Award-Winning Flagship Studio · Bogotá
          </div>

          <h1 className="mt-6 font-serif text-4xl font-semibold leading-[1.08] tracking-tight text-ivory sm:text-5xl lg:text-6xl">
            World-Class Custom Ink in Bogotá—Plus a Curated Weekend Escape.
          </h1>

          <p className="mt-6 max-w-2xl text-base leading-relaxed text-stone sm:text-lg">
            Commission a custom piece inside our flagship multi-story Bogotá
            studio led by <strong className="text-ivory">Cinturia</strong>—winner
            of major tattoo competitions across the United States—paired with
            boutique lodging, private airport transfers, and healing-aware local
            sightseeing for roughly the price of a large custom tattoo alone in
            the US or Canada.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              href="/book"
              className="inline-flex items-center gap-2 rounded-lg bg-gold px-6 py-3.5 text-sm font-semibold text-obsidian transition hover:bg-gold-light"
            >
              <Calendar className="h-4 w-4" />
              Book a Date
            </Link>

            <Link
              href="/#how-it-works"
              className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-surface px-6 py-3.5 text-sm font-semibold text-ivory transition hover:border-gold/60 hover:text-gold"
            >
              Start Artist Assessment
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid gap-4 border-t border-white/10 pt-6 sm:grid-cols-3">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
              <div>
                <p className="text-xs font-semibold text-ivory">
                  Hospital-Grade Hygiene
                </p>
                <p className="text-xs text-stone">
                  Bilingual studio & international sterilization
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Award className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
              <div>
                <p className="text-xs font-semibold text-ivory">
                  10 Resident Specialists
                </p>
                <p className="text-xs text-stone">
                  Matched strictly to your style & scale
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Plane className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
              <div>
                <p className="text-xs font-semibold text-ivory">
                  Transparent Pricing
                </p>
                <p className="text-xs text-stone">
                  25% deposit locks dates · Flights not included
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-surface shadow-2xl">
            <div className="relative aspect-[4/5] w-full">
              <Image
                src="https://images.unsplash.com/photo-1598371839696-5c5bb00bdc28?auto=format&fit=crop&w=1200&q=85"
                alt="Custom tattoo session inside TravelTattoo Bogotá flagship studio"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 42vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/30 to-transparent" />
            </div>

            <div className="absolute inset-x-0 bottom-0 p-6">
              <div className="rounded-xl border border-white/10 bg-obsidian/85 p-4 backdrop-blur-md">
                <p className="text-[11px] uppercase tracking-[0.2em] text-gold">
                  End-to-End Concierge
                </p>
                <p className="mt-1 font-serif text-lg text-ivory">
                  Lock your tattoo start date first. We build your hotel,
                  transfers, and Bogotá itinerary around it.
                </p>
                <p className="mt-2 text-xs text-stone">
                  Note: Round-trip airfare / flight tickets are excluded from all
                  packages due to dynamic airline pricing.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
