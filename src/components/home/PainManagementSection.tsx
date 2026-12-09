import { AlertTriangle, HeartPulse, ShieldAlert } from "lucide-react";
import { PAIN_MANAGEMENT_MEDICAL_NOTICE } from "@/lib/constants";
import { formatUsd } from "@/lib/utils";
import type { Addon } from "@/types/database";

interface PainManagementSectionProps {
  addons: Addon[];
}

export function PainManagementSection({ addons }: PainManagementSectionProps) {
  return (
    <section
      id="pain-management"
      className="border-b border-white/10 bg-surface/60 py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-gold">
            Comfort-First Studio Protocols
          </p>
          <h2 className="mt-3 font-serif text-3xl font-semibold text-ivory sm:text-4xl">
            Optional Pain Management for Intensive Sessions
          </h2>
          <p className="mt-4 text-base leading-relaxed text-stone">
            Sitting 6–8 hours for large-scale realism or rib/chest work does
            not have to be an endurance test. Add medical-grade comfort options
            to any TravelTattoo package during checkout.
          </p>
        </div>

        <div className="mt-10 grid gap-8 md:grid-cols-2">
          {addons.map((addon) => (
            <div
              key={addon.id}
              className="flex flex-col justify-between rounded-2xl border border-white/10 bg-obsidian p-7"
            >
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-gold/30 bg-gold/10 text-gold">
                    <HeartPulse className="h-5 w-5" />
                  </div>
                  <div className="text-right">
                    <span className="font-mono text-2xl font-semibold text-gold">
                      +{formatUsd(Number(addon.price_usd))}
                    </span>
                    <span className="block text-[11px] text-stone">
                      Optional Add-On (USD)
                    </span>
                  </div>
                </div>

                <h3 className="mt-5 font-serif text-2xl font-semibold text-ivory">
                  {addon.name}
                </h3>

                <p className="mt-3 text-sm leading-relaxed text-stone">
                  {addon.description}
                </p>
              </div>

              {addon.medical_disclaimer && (
                <div className="mt-6 rounded-xl border border-amber-500/25 bg-amber-500/5 p-4 text-xs leading-relaxed text-amber-200/90">
                  <div className="flex items-start gap-2">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                    <span>{addon.medical_disclaimer}</span>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="mt-8 rounded-xl border border-white/10 bg-obsidian/90 p-5 text-xs leading-relaxed text-stone">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
            <p>{PAIN_MANAGEMENT_MEDICAL_NOTICE}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
