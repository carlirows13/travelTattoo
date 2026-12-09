"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  CalendarCog,
  CreditCard,
  Inbox,
  Loader2,
  LogOut,
  Package as PackageIcon,
  Palette,
  RefreshCw,
} from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import type { AdminOverviewData } from "@/components/admin/types";
import { BookingsTab } from "@/components/admin/BookingsTab";
import { ArtistsTab } from "@/components/admin/ArtistsTab";
import { PackagesAddonsTab } from "@/components/admin/PackagesAddonsTab";
import { CalendarSettingsTab } from "@/components/admin/CalendarSettingsTab";
import { AssessmentsInquiriesTab } from "@/components/admin/AssessmentsInquiriesTab";

type AdminTab = "bookings" | "artists" | "packages" | "calendar" | "leads";

export function AdminDashboard({ adminEmail }: { adminEmail: string }) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>("bookings");
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Unable to load admin overview.");
      }
      setData(json as AdminOverviewData);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load admin overview."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleLogout = async () => {
    const supabase = createBrowserSupabaseClient();
    await supabase.auth.signOut();
    router.push("/admin/login");
    router.refresh();
  };

  const tabs: Array<{ id: AdminTab; label: string; icon: typeof CreditCard }> = [
    { id: "bookings", label: "Bookings & Payments", icon: CreditCard },
    { id: "artists", label: "Artists & Portfolios", icon: Palette },
    { id: "packages", label: "Packages & Add-Ons", icon: PackageIcon },
    { id: "calendar", label: "Calendar & FX Rate", icon: CalendarCog },
    { id: "leads", label: "Assessments & Inquiries", icon: Inbox },
  ];

  return (
    <div className="min-h-screen bg-obsidian text-ivory">
      <header className="border-b border-white/10 bg-surface">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full border border-gold/50 bg-gold/10 font-serif text-base font-semibold text-gold">
              TT
            </div>
            <div>
              <h1 className="font-serif text-xl font-semibold text-ivory">
                TravelTattoo Admin Studio
              </h1>
              <p className="text-xs text-stone">Signed in as {adminEmail}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="rounded-lg border border-white/15 px-3.5 py-2 text-xs font-medium text-stone hover:text-ivory"
            >
              View Live Site
            </Link>
            <button
              type="button"
              onClick={loadOverview}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3.5 py-2 text-xs font-medium text-ivory hover:border-gold"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2 text-xs font-medium text-red-200 hover:bg-red-500/20"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <nav className="flex gap-2 overflow-x-auto pb-3">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                    active
                      ? "bg-gold text-obsidian"
                      : "border border-white/10 bg-obsidian text-stone hover:text-ivory"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {loading && !data ? (
          <div className="flex items-center justify-center py-24 text-sm text-stone">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-gold" />
            Loading studio records...
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-6 text-sm text-red-200">
            {error}
          </div>
        ) : data ? (
          <>
            {activeTab === "bookings" && (
              <BookingsTab data={data} onReload={loadOverview} />
            )}
            {activeTab === "artists" && (
              <ArtistsTab artists={data.artists} onReload={loadOverview} />
            )}
            {activeTab === "packages" && (
              <PackagesAddonsTab
                packages={data.packages}
                addons={data.addons}
                onReload={loadOverview}
              />
            )}
            {activeTab === "calendar" && (
              <CalendarSettingsTab
                settings={data.settings}
                blackouts={data.blackouts}
                artists={data.artists}
                onReload={loadOverview}
              />
            )}
            {activeTab === "leads" && (
              <AssessmentsInquiriesTab
                assessments={data.assessments}
                inquiries={data.inquiries}
                artists={data.artists}
                onReload={loadOverview}
              />
            )}
          </>
        ) : null}
      </main>
    </div>
  );
}
