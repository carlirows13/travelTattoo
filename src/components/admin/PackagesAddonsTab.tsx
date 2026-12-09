"use client";

import { useState } from "react";
import { Loader2, Save } from "lucide-react";
import type { Addon, Package } from "@/types/database";

interface PackagesAddonsTabProps {
  packages: Package[];
  addons: Addon[];
  onReload: () => Promise<void>;
}

export function PackagesAddonsTab({
  packages,
  addons,
  onReload,
}: PackagesAddonsTabProps) {
  const [savingId, setSavingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [pkgDrafts, setPkgDrafts] = useState<
    Record<
      string,
      {
        name: string;
        tagline: string;
        price_usd: number;
        nights: number;
        session_scope: string;
        inclusionsText: string;
        is_featured: boolean;
        is_active: boolean;
      }
    >
  >(() =>
    Object.fromEntries(
      packages.map((p) => [
        p.id,
        {
          name: p.name,
          tagline: p.tagline,
          price_usd: Number(p.price_usd),
          nights: p.nights,
          session_scope: p.session_scope,
          inclusionsText: p.inclusions.join("\n"),
          is_featured: p.is_featured,
          is_active: p.is_active,
        },
      ])
    )
  );

  const [addonDrafts, setAddonDrafts] = useState<
    Record<
      string,
      {
        name: string;
        description: string;
        medical_disclaimer: string;
        price_usd: number;
        is_active: boolean;
      }
    >
  >(() =>
    Object.fromEntries(
      addons.map((a) => [
        a.id,
        {
          name: a.name,
          description: a.description,
          medical_disclaimer: a.medical_disclaimer,
          price_usd: Number(a.price_usd),
          is_active: a.is_active,
        },
      ])
    )
  );

  const savePackage = async (id: string) => {
    const d = pkgDrafts[id];
    if (!d) return;
    setSavingId(id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/packages/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: d.name,
          tagline: d.tagline,
          price_usd: Number(d.price_usd),
          nights: Number(d.nights),
          session_scope: d.session_scope,
          inclusions: d.inclusionsText
            .split("\n")
            .map((l) => l.trim())
            .filter(Boolean),
          is_featured: d.is_featured,
          is_active: d.is_active,
        }),
      });
      if (!res.ok) throw new Error("Failed to save package.");
      await onReload();
      setFeedback(`Saved package "${d.name}".`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSavingId(null);
    }
  };

  const saveAddon = async (id: string) => {
    const d = addonDrafts[id];
    if (!d) return;
    setSavingId(id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/addons/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: d.name,
          description: d.description,
          medical_disclaimer: d.medical_disclaimer,
          price_usd: Number(d.price_usd),
          is_active: d.is_active,
        }),
      });
      if (!res.ok) throw new Error("Failed to save add-on.");
      await onReload();
      setFeedback(`Saved add-on "${d.name}".`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-10">
      {feedback && (
        <div className="rounded-lg border border-gold/40 bg-gold/10 px-4 py-3 text-xs text-gold-light">
          {feedback}
        </div>
      )}

      <section className="space-y-4">
        <h2 className="font-serif text-2xl font-semibold text-ivory">
          Weekend Packages (USD)
        </h2>
        <div className="grid gap-6 lg:grid-cols-3">
          {packages.map((pkg) => {
            const d = pkgDrafts[pkg.id];
            if (!d) return null;
            return (
              <div
                key={pkg.id}
                className="space-y-3 rounded-2xl border border-white/10 bg-surface p-5 text-xs"
              >
                <div>
                  <label className="block text-stone">Package Title</label>
                  <input
                    type="text"
                    value={d.name}
                    onChange={(e) =>
                      setPkgDrafts({
                        ...pkgDrafts,
                        [pkg.id]: { ...d, name: e.target.value },
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-white/15 bg-obsidian px-3 py-2 text-ivory"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-stone">Price (USD)</label>
                    <input
                      type="number"
                      value={d.price_usd}
                      onChange={(e) =>
                        setPkgDrafts({
                          ...pkgDrafts,
                          [pkg.id]: {
                            ...d,
                            price_usd: Number(e.target.value),
                          },
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-white/15 bg-obsidian px-3 py-2 font-mono text-gold"
                    />
                  </div>
                  <div>
                    <label className="block text-stone">Nights</label>
                    <input
                      type="number"
                      value={d.nights}
                      onChange={(e) =>
                        setPkgDrafts({
                          ...pkgDrafts,
                          [pkg.id]: { ...d, nights: Number(e.target.value) },
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-white/15 bg-obsidian px-3 py-2 font-mono text-ivory"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-stone">Tagline</label>
                  <input
                    type="text"
                    value={d.tagline}
                    onChange={(e) =>
                      setPkgDrafts({
                        ...pkgDrafts,
                        [pkg.id]: { ...d, tagline: e.target.value },
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-white/15 bg-obsidian px-3 py-2 text-ivory"
                  />
                </div>
                <div>
                  <label className="block text-stone">Session Scope</label>
                  <input
                    type="text"
                    value={d.session_scope}
                    onChange={(e) =>
                      setPkgDrafts({
                        ...pkgDrafts,
                        [pkg.id]: { ...d, session_scope: e.target.value },
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-white/15 bg-obsidian px-3 py-2 text-ivory"
                  />
                </div>
                <div>
                  <label className="block text-stone">
                    Inclusions (one per line)
                  </label>
                  <textarea
                    rows={5}
                    value={d.inclusionsText}
                    onChange={(e) =>
                      setPkgDrafts({
                        ...pkgDrafts,
                        [pkg.id]: { ...d, inclusionsText: e.target.value },
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-white/15 bg-obsidian px-3 py-2 text-ivory"
                  />
                </div>
                <div className="flex items-center justify-between pt-2">
                  <label className="flex items-center gap-2 text-ivory">
                    <input
                      type="checkbox"
                      checked={d.is_featured}
                      onChange={(e) =>
                        setPkgDrafts({
                          ...pkgDrafts,
                          [pkg.id]: { ...d, is_featured: e.target.checked },
                        })
                      }
                      className="accent-[#C8A25A]"
                    />
                    Featured
                  </label>
                  <label className="flex items-center gap-2 text-ivory">
                    <input
                      type="checkbox"
                      checked={d.is_active}
                      onChange={(e) =>
                        setPkgDrafts({
                          ...pkgDrafts,
                          [pkg.id]: { ...d, is_active: e.target.checked },
                        })
                      }
                      className="accent-[#C8A25A]"
                    />
                    Active
                  </label>
                </div>
                <button
                  type="button"
                  disabled={savingId === pkg.id}
                  onClick={() => savePackage(pkg.id)}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-gold px-4 py-2.5 font-semibold text-obsidian hover:bg-gold-light"
                >
                  {savingId === pkg.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  Update Package
                </button>
              </div>
            );
          })}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-serif text-2xl font-semibold text-ivory">
          Pain Management Add-Ons (USD)
        </h2>
        <div className="grid gap-6 md:grid-cols-2">
          {addons.map((addon) => {
            const d = addonDrafts[addon.id];
            if (!d) return null;
            return (
              <div
                key={addon.id}
                className="space-y-3 rounded-2xl border border-white/10 bg-surface p-5 text-xs"
              >
                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2">
                    <label className="block text-stone">Add-On Name</label>
                    <input
                      type="text"
                      value={d.name}
                      onChange={(e) =>
                        setAddonDrafts({
                          ...addonDrafts,
                          [addon.id]: { ...d, name: e.target.value },
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-white/15 bg-obsidian px-3 py-2 text-ivory"
                    />
                  </div>
                  <div>
                    <label className="block text-stone">Price (USD)</label>
                    <input
                      type="number"
                      value={d.price_usd}
                      onChange={(e) =>
                        setAddonDrafts({
                          ...addonDrafts,
                          [addon.id]: {
                            ...d,
                            price_usd: Number(e.target.value),
                          },
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-white/15 bg-obsidian px-3 py-2 font-mono text-gold"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-stone">Description</label>
                  <textarea
                    rows={3}
                    value={d.description}
                    onChange={(e) =>
                      setAddonDrafts({
                        ...addonDrafts,
                        [addon.id]: { ...d, description: e.target.value },
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-white/15 bg-obsidian px-3 py-2 text-ivory"
                  />
                </div>
                <div>
                  <label className="block text-stone">Medical Disclaimer</label>
                  <textarea
                    rows={2}
                    value={d.medical_disclaimer}
                    onChange={(e) =>
                      setAddonDrafts({
                        ...addonDrafts,
                        [addon.id]: {
                          ...d,
                          medical_disclaimer: e.target.value,
                        },
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-white/15 bg-obsidian px-3 py-2 text-ivory"
                  />
                </div>
                <div className="flex items-center justify-between pt-2">
                  <label className="flex items-center gap-2 text-ivory">
                    <input
                      type="checkbox"
                      checked={d.is_active}
                      onChange={(e) =>
                        setAddonDrafts({
                          ...addonDrafts,
                          [addon.id]: { ...d, is_active: e.target.checked },
                        })
                      }
                      className="accent-[#C8A25A]"
                    />
                    Active
                  </label>
                  <button
                    type="button"
                    disabled={savingId === addon.id}
                    onClick={() => saveAddon(addon.id)}
                    className="inline-flex items-center gap-2 rounded-lg bg-gold px-4 py-2 font-semibold text-obsidian hover:bg-gold-light"
                  >
                    {savingId === addon.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Save className="h-3.5 w-3.5" />
                    )}
                    Update Add-On
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
