import Link from "next/link";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { Navbar } from "@/components/home/Navbar";
import { Footer } from "@/components/home/Footer";
import {
  DEPOSIT_POLICY_CLAUSES,
  PAIN_MANAGEMENT_MEDICAL_NOTICE,
  POLICY_VERSION,
} from "@/lib/constants";

export default function PoliciesPage() {
  return (
    <div className="min-h-screen bg-obsidian text-ivory">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-medium text-stone hover:text-gold"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to TravelTattoo
        </Link>

        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.22em] text-gold">
          Policy Version {POLICY_VERSION}
        </p>
        <h1 className="mt-2 font-serif text-4xl font-semibold text-ivory">
          Deposit, Cancellation & Travel Agreement
        </h1>
        <p className="mt-3 text-sm text-stone">
          All clients accept these terms prior to initiating a 25% deposit
          checkout via Wompi Colombia.
        </p>

        <div className="mt-8 space-y-4">
          {DEPOSIT_POLICY_CLAUSES.map((clause) => (
            <section
              key={clause.title}
              className="rounded-2xl border border-white/10 bg-surface p-6"
            >
              <h2 className="font-serif text-xl font-semibold text-ivory">
                {clause.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-stone">
                {clause.body}
              </p>
            </section>
          ))}
        </div>

        <section
          id="medical"
          className="mt-10 rounded-2xl border border-amber-500/30 bg-amber-500/5 p-6"
        >
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
            <div>
              <h2 className="font-serif text-xl font-semibold text-amber-200">
                Pain Management & IV Analgesia Medical Disclaimer
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-amber-100/85">
                {PAIN_MANAGEMENT_MEDICAL_NOTICE}
              </p>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
