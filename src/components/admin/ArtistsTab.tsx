"use client";

import { useState, type ChangeEvent } from "react";
import Image from "next/image";
import { Loader2, Plus, Save, Trash2, Upload, X } from "lucide-react";
import { TATTOO_STYLES } from "@/lib/constants";
import type { Artist } from "@/types/database";

interface ArtistsTabProps {
  artists: Artist[];
  onReload: () => Promise<void>;
}

interface ArtistFormState {
  id?: string;
  name: string;
  slug: string;
  role_title: string;
  bio: string;
  styles: string[];
  awardsText: string;
  avatar_url: string;
  portfolio_urls: string[];
  is_owner: boolean;
  is_active: boolean;
  daily_available: boolean;
  max_daily_bookings: number;
  display_order: number;
}

const EMPTY_FORM: ArtistFormState = {
  name: "",
  slug: "",
  role_title: "",
  bio: "",
  styles: ["Realism"],
  awardsText: "",
  avatar_url: "",
  portfolio_urls: [],
  is_owner: false,
  is_active: true,
  daily_available: true,
  max_daily_bookings: 1,
  display_order: 20,
};

export function ArtistsTab({ artists, onReload }: ArtistsTabProps) {
  const [editing, setEditing] = useState<ArtistFormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openEdit = (artist: Artist) => {
    setError(null);
    setEditing({
      id: artist.id,
      name: artist.name,
      slug: artist.slug,
      role_title: artist.role_title,
      bio: artist.bio,
      styles: artist.styles,
      awardsText: artist.awards.join("\n"),
      avatar_url: artist.avatar_url,
      portfolio_urls: artist.portfolio_urls,
      is_owner: artist.is_owner,
      is_active: artist.is_active,
      daily_available: artist.daily_available,
      max_daily_bookings: artist.max_daily_bookings,
      display_order: artist.display_order,
    });
  };

  const uploadToStorage = async (
    file: File,
    folder: string
  ): Promise<string> => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", folder);

    const res = await fetch("/api/admin/artists/upload", {
      method: "POST",
      body: fd,
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || "Upload failed");
    return json.publicUrl as string;
  };

  const handleAvatarUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editing) return;
    setUploadingAvatar(true);
    setError(null);
    try {
      const publicUrl = await uploadToStorage(
        file,
        editing.slug || "portraits"
      );
      setEditing((prev) => (prev ? { ...prev, avatar_url: publicUrl } : prev));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Avatar upload failed.");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleGalleryUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0 || !editing) return;
    setUploadingGallery(true);
    setError(null);
    try {
      const uploaded: string[] = [];
      for (const file of files) {
        const url = await uploadToStorage(
          file,
          `${editing.slug || "artist"}/gallery`
        );
        uploaded.push(url);
      }
      setEditing((prev) =>
        prev
          ? { ...prev, portfolio_urls: [...prev.portfolio_urls, ...uploaded] }
          : prev
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gallery upload failed.");
    } finally {
      setUploadingGallery(false);
    }
  };

  const handleSave = async () => {
    if (!editing) return;
    setSaving(true);
    setError(null);
    try {
      const payload = {
        name: editing.name,
        slug:
          editing.slug ||
          editing.name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/(^-|-$)/g, ""),
        role_title: editing.role_title,
        bio: editing.bio,
        styles: editing.styles,
        awards: editing.awardsText
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean),
        avatar_url: editing.avatar_url,
        portfolio_urls: editing.portfolio_urls,
        is_owner: editing.is_owner,
        is_active: editing.is_active,
        daily_available: editing.daily_available,
        max_daily_bookings: Number(editing.max_daily_bookings) || 1,
        display_order: Number(editing.display_order) || 50,
      };

      const res = editing.id
        ? await fetch(`/api/admin/artists/${editing.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          })
        : await fetch("/api/admin/artists", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Unable to save artist.");
      await onReload();
      setEditing(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save artist.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (artist: Artist) => {
    if (!window.confirm(`Delete ${artist.name}? This cannot be undone.`)) return;
    await fetch(`/api/admin/artists/${artist.id}`, { method: "DELETE" });
    await onReload();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-ivory">
            Resident Artists & Portfolio Manager
          </h2>
          <p className="text-xs text-stone">
            Upload portraits & portfolio works directly to Supabase Storage (
            <code>artist-portfolios</code>).
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setError(null);
            setEditing({ ...EMPTY_FORM });
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-gold px-4 py-2.5 text-xs font-semibold text-obsidian hover:bg-gold-light"
        >
          <Plus className="h-4 w-4" />
          Add Artist
        </button>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {artists.map((artist) => (
          <div
            key={artist.id}
            className="flex flex-col justify-between rounded-2xl border border-white/10 bg-surface p-5"
          >
            <div>
              <div className="flex items-center gap-3">
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-obsidian">
                  {artist.avatar_url && (
                    <Image
                      src={artist.avatar_url}
                      alt={artist.name}
                      fill
                      sizes="56px"
                      className="object-cover"
                    />
                  )}
                </div>
                <div>
                  <h3 className="font-serif text-lg font-semibold text-ivory">
                    {artist.name}
                  </h3>
                  <p className="text-xs text-stone">{artist.role_title}</p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {artist.styles.map((s) => (
                  <span
                    key={s}
                    className="rounded border border-white/10 bg-obsidian px-2 py-0.5 text-[10px] text-ivory"
                  >
                    {s}
                  </span>
                ))}
              </div>

              <p className="mt-3 text-[11px] text-stone">
                Status: {artist.is_active ? "Active" : "Hidden"} · Daily Booking:{" "}
                {artist.daily_available ? "Open" : "Paused"} ·{" "}
                {artist.portfolio_urls.length} gallery photos
              </p>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
              <button
                type="button"
                onClick={() => openEdit(artist)}
                className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-ivory hover:border-gold"
              >
                Edit & Upload Photos
              </button>
              <button
                type="button"
                onClick={() => handleDelete(artist)}
                aria-label={`Delete ${artist.name}`}
                className="rounded-lg border border-red-500/30 p-1.5 text-red-300 hover:bg-red-500/15"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Editor Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setEditing(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-white/15 bg-surface p-6 sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <h3 className="font-serif text-2xl font-semibold text-ivory">
                {editing.id ? `Edit ${editing.name}` : "New Resident Artist"}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg border border-white/10 p-2 text-stone hover:text-ivory"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {error && (
              <div className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">
                {error}
              </div>
            )}

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-ivory">
                  Name *
                </label>
                <input
                  type="text"
                  value={editing.name}
                  onChange={(e) =>
                    setEditing({ ...editing, name: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-white/15 bg-obsidian px-3 py-2 text-xs text-ivory"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ivory">
                  Slug (lowercase-hyphens) *
                </label>
                <input
                  type="text"
                  value={editing.slug}
                  onChange={(e) =>
                    setEditing({ ...editing, slug: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-white/15 bg-obsidian px-3 py-2 text-xs text-ivory"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-ivory">
                  Role Title *
                </label>
                <input
                  type="text"
                  value={editing.role_title}
                  onChange={(e) =>
                    setEditing({ ...editing, role_title: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-white/15 bg-obsidian px-3 py-2 text-xs text-ivory"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-ivory">
                  Biography *
                </label>
                <textarea
                  rows={3}
                  value={editing.bio}
                  onChange={(e) =>
                    setEditing({ ...editing, bio: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-white/15 bg-obsidian px-3 py-2 text-xs text-ivory"
                />
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-xs font-medium text-ivory">
                Styles
              </label>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {TATTOO_STYLES.map((style) => {
                  const active = editing.styles.includes(style);
                  return (
                    <button
                      key={style}
                      type="button"
                      onClick={() =>
                        setEditing({
                          ...editing,
                          styles: active
                            ? editing.styles.filter((s) => s !== style)
                            : [...editing.styles, style],
                        })
                      }
                      className={`rounded-md px-2.5 py-1 text-[11px] ${
                        active
                          ? "bg-gold text-obsidian font-semibold"
                          : "border border-white/10 bg-obsidian text-stone"
                      }`}
                    >
                      {style}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-xs font-medium text-ivory">
                Competition Awards (one per line)
              </label>
              <textarea
                rows={3}
                value={editing.awardsText}
                onChange={(e) =>
                  setEditing({ ...editing, awardsText: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-white/15 bg-obsidian px-3 py-2 text-xs text-ivory"
              />
            </div>

            {/* Avatar Upload */}
            <div className="mt-5 rounded-xl border border-white/10 bg-obsidian p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-ivory">
                    Main Portrait Image
                  </p>
                  <p className="text-[11px] text-stone truncate max-w-md">
                    {editing.avatar_url || "No portrait uploaded yet"}
                  </p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-gold/50 px-3 py-1.5 text-xs font-semibold text-gold hover:bg-gold/10">
                  {uploadingAvatar ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  Upload Portrait
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleAvatarUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            {/* Portfolio Gallery Upload */}
            <div className="mt-4 rounded-xl border border-white/10 bg-obsidian p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs font-semibold text-ivory">
                  Portfolio Gallery ({editing.portfolio_urls.length} images)
                </p>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-gold/50 px-3 py-1.5 text-xs font-semibold text-gold hover:bg-gold/10">
                  {uploadingGallery ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  Add Portfolio Photos
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleGalleryUpload}
                    className="hidden"
                  />
                </label>
              </div>

              {editing.portfolio_urls.length > 0 && (
                <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {editing.portfolio_urls.map((url, idx) => (
                    <div
                      key={`${url}-${idx}`}
                      className="group relative aspect-square overflow-hidden rounded-lg border border-white/10"
                    >
                      <Image
                        src={url}
                        alt={`Portfolio ${idx + 1}`}
                        fill
                        sizes="120px"
                        className="object-cover"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setEditing({
                            ...editing,
                            portfolio_urls: editing.portfolio_urls.filter(
                              (_, i) => i !== idx
                            ),
                          })
                        }
                        aria-label="Remove portfolio photo"
                        className="absolute right-1 top-1 rounded bg-black/75 p-1 text-red-300 hover:text-red-200"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
              <label className="flex items-center gap-2 text-ivory">
                <input
                  type="checkbox"
                  checked={editing.is_active}
                  onChange={(e) =>
                    setEditing({ ...editing, is_active: e.target.checked })
                  }
                  className="accent-[#C8A25A]"
                />
                Active
              </label>
              <label className="flex items-center gap-2 text-ivory">
                <input
                  type="checkbox"
                  checked={editing.daily_available}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      daily_available: e.target.checked,
                    })
                  }
                  className="accent-[#C8A25A]"
                />
                Bookable Daily
              </label>
              <label className="flex items-center gap-2 text-ivory">
                <input
                  type="checkbox"
                  checked={editing.is_owner}
                  onChange={(e) =>
                    setEditing({ ...editing, is_owner: e.target.checked })
                  }
                  className="accent-[#C8A25A]"
                />
                Studio Founder
              </label>
              <div>
                <input
                  type="number"
                  value={editing.display_order}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      display_order: Number(e.target.value),
                    })
                  }
                  placeholder="Order"
                  className="w-full rounded border border-white/15 bg-obsidian px-2 py-1 text-xs text-ivory"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3 border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg border border-white/15 px-4 py-2 text-xs text-stone"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 rounded-lg bg-gold px-5 py-2 text-xs font-semibold text-obsidian hover:bg-gold-light"
              >
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                Save Artist
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
