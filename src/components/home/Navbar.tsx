"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X, Calendar } from "lucide-react";

const NAV_LINKS = [
  { href: "/#how-it-works", label: "How It Works" },
  { href: "/#why-bogota", label: "Why Bogotá" },
  { href: "/#the-studio", label: "The Studio" },
  { href: "/#pain-management", label: "Pain Management" },
  { href: "/#packages", label: "Packages" },
  { href: "/#contact", label: "Contact" },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-obsidian/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <Link href="/" className="group flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full border border-gold/50 bg-gold/10 font-serif text-lg font-semibold text-gold">
            TT
          </div>
          <div>
            <span className="font-serif text-xl font-semibold tracking-wide text-ivory transition-colors group-hover:text-gold">
              TravelTattoo
            </span>
            <span className="block text-[10px] uppercase tracking-[0.25em] text-stone">
              Bogotá Flagship
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-7 lg:flex">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-stone transition-colors hover:text-ivory"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <Link
            href="/book"
            className="inline-flex items-center gap-2 rounded-lg bg-gold px-5 py-2.5 text-sm font-semibold text-obsidian transition hover:bg-gold-light"
          >
            <Calendar className="h-4 w-4" />
            Book a Date
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          className="inline-flex items-center justify-center rounded-lg border border-white/10 p-2 text-ivory lg:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-white/10 bg-surface px-4 py-5 lg:hidden">
          <div className="flex flex-col space-y-4">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="text-sm font-medium text-ivory/90 hover:text-gold"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/book"
              onClick={() => setMobileOpen(false)}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-gold px-5 py-3 text-sm font-semibold text-obsidian"
            >
              <Calendar className="h-4 w-4" />
              Book a Date
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
