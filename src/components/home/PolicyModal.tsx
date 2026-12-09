"use client";

import { X } from "lucide-react";
import {
  DEPOSIT_POLICY_CLAUSES,
  PAIN_MANAGEMENT_MEDICAL_NOTICE,
  POLICY_VERSION,
} from "@/lib/constants";

interface PolicyModalProps {
  open: boolean;
  onClose: () => void;
}

export function PolicyModal({ open, onClose }: PolicyModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col rounded-2xl border border-white/15 bg-surface"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-gold">
              Policy Version {POLICY_VERSION}
            </p>
            <h3 className="font-serif text-2xl font-semibold text-ivory">
              Deposit, Cancellation & Travel Agreement
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close policy modal"
            className="rounded-lg border border-white/10 p-2 text-stone hover:text-ivory"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto px-6 py-5 text-xs leading-relaxed text-stone">
          {DEPOSIT_POLICY_CLAUSES.map((clause) => (
            <div
              key={clause.title}
              className="rounded-xl border border-white/10 bg-obsidian/70 p-4"
            >
              <h4 className="font-semibold text-ivory">{clause.title}</h4>
              <p className="mt-1.5">{clause.body}</p>
            </div>
          ))}

          <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-4 text-amber-200/90">
            <h4 className="font-semibold text-amber-300">
              Pain Management Medical Screening Notice
            </h4>
            <p className="mt-1.5">{PAIN_MANAGEMENT_MEDICAL_NOTICE}</p>
          </div>
        </div>

        <div className="flex justify-end border-t border-white/10 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-gold px-5 py-2 text-xs font-semibold text-obsidian hover:bg-gold-light"
          >
            I Understand
          </button>
        </div>
      </div>
    </div>
  );
}
