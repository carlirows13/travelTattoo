"use client";

import { MessageCircle } from "lucide-react";

export function FloatingWhatsApp() {
  const number = (
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "573001234567"
  ).replace(/[^\d]/g, "");

  const text = encodeURIComponent(
    "Hi TravelTattoo Bogotá! I'm interested in booking a custom tattoo weekend package and have a quick question."
  );

  return (
    <a
      href={`https://wa.me/${number}?text=${text}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with TravelTattoo on WhatsApp"
      className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 rounded-full border border-emerald-400/40 bg-emerald-600 px-4 py-3 text-xs font-semibold text-white shadow-2xl transition hover:scale-105 hover:bg-emerald-500"
    >
      <MessageCircle className="h-4 w-4" />
      <span className="hidden sm:inline">WhatsApp Concierge</span>
    </a>
  );
}
