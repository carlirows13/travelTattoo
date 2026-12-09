import Link from "next/link";
import { Instagram, Mail, MapPin, MessageCircle } from "lucide-react";

export function Footer() {
  const whatsappNumber = (
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "573001234567"
  ).replace(/[^\d]/g, "");

  return (
    <footer className="bg-obsidian py-14 text-stone">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 md:grid-cols-4 lg:px-8">
        <div className="md:col-span-2">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full border border-gold/50 bg-gold/10 font-serif text-sm font-semibold text-gold">
              TT
            </div>
            <span className="font-serif text-xl font-semibold text-ivory">
              TravelTattoo
            </span>
          </div>
          <p className="mt-4 max-w-md text-xs leading-relaxed">
            Curated tattoo-tourism experiences at Bogotá&apos;s flagship
            multi-story studio led by Cinturia. Custom artistry, boutique stays,
            and private hospitality for collectors from the United States and
            Canada. Round-trip airfare is excluded from all packages.
          </p>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-[0.2em] text-ivory">
            Bogotá Studio
          </h4>
          <ul className="mt-4 space-y-2.5 text-xs">
            <li className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 text-gold" />
              Zona G / Chapinero, Bogotá, Colombia
            </li>
            <li className="flex items-center gap-2">
              <Mail className="h-3.5 w-3.5 text-gold" />
              <a
                href="mailto:carlirows@gmail.com"
                className="hover:text-ivory"
              >
                carlirows@gmail.com
              </a>
            </li>
            <li className="flex items-center gap-2">
              <MessageCircle className="h-3.5 w-3.5 text-gold" />
              <a
                href={`https://wa.me/${whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-ivory"
              >
                WhatsApp Concierge
              </a>
            </li>
            <li className="flex items-center gap-2">
              <Instagram className="h-3.5 w-3.5 text-gold" />
              <span>@traveltattoo.bogota</span>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-[0.2em] text-ivory">
            Policies & Access
          </h4>
          <ul className="mt-4 space-y-2.5 text-xs">
            <li>
              <Link href="/policies" className="hover:text-gold">
                Deposit & Cancellation Policy
              </Link>
            </li>
            <li>
              <Link href="/policies#medical" className="hover:text-gold">
                Pain Management Medical Notice
              </Link>
            </li>
            <li>
              <Link href="/book" className="hover:text-gold">
                Check Live Date Availability
              </Link>
            </li>
            <li>
              <Link href="/admin" className="text-stone/60 hover:text-ivory">
                Studio Admin Portal
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="mx-auto mt-10 max-w-7xl border-t border-white/10 px-4 pt-6 text-xs text-stone/70 sm:px-6 lg:px-8">
        © {new Date().getFullYear()} TravelTattoo Bogotá. All rights reserved.
      </div>
    </footer>
  );
}
