"use client";

import { useState } from "react";
import { Loader2, Plus, RefreshCw, Save, Trash2 } from "lucide-react";
import type { Artist, BlackoutDate, StudioSettings } from "@/types/database";

interface CalendarSettingsTabProps {
  settings: StudioSettings;
  blackouts: BlackoutDate[];
  artists: Artist[];
  onReload: () => Promise<void>;
}

const WEEKDAYS = [
  { val: 0, label: "Sun" },
  { val: 1, label: "Mon" },
  { val: 2, label: "Tue" },
  { val: 3, label: "Wed" },
  { val: 4, label: "Thu" },
  { val: 5, label: "Fri" },
  { val: 6, label: "Sat" },
];

export function CalendarSettingsTab({
  settings,
  blackouts,
  artists,
  onReload,
}: CalendarSettingsTabProps) {
  const [minLeadDays, setMinLeadDays] = useState(settings.min_lead_days);
  const [maxStudioDaily, setMaxStudioDaily] = useState(
    settings.max_daily_studio_bookings
  );
  const [maxArtistDaily, setMaxArtistDaily] = useState(
    settings.max_daily_artist_bookings
  );
  const [depositPct, setDepositPct] = useState(settings.deposit_percentage);
  const [fxRate, setFxRate] = useState(settings.usd_to_cop_rate);
  const [consultDays, setConsultDays] = useState<number[]>(
    settings.consultation_hours_cot.days
  );
  const [consultStart, setConsultStart] = useState(
    settings.consultation_hours_cot.start
  );
  const [consultEnd, setConsultEnd] = useState(
    settings.consultation_hours_cot.end
  );
  const [slotDuration, setSlotDuration] = useState(
    settings.consultation_duration_minutes
  );
  const [meetingUrl, setMeetingUrl] = useState(settings.default_meeting_url);

  const [blackoutDate, setBlackoutDate] = useState("");
  const [blackoutArtistId, setBlackoutArtistId] = useState("");
  const [blackoutReason, setBlackoutReason] = useState("");

  const [saving, setSaving] = useState(false);
  const [fetchingFx, setFetchingFx] = useState(false);
  const [addingBlackout, setAddingBlackout] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const artistMap = new Map(artists.map((a) => [a.id, a.name]));

  const handleSaveSettings = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          min_lead_days: Number(minLeadDays),
          max_daily_studio_bookings: Number(maxStudioDaily),
          max_daily_artist_bookings: Number(maxArtistDaily),
          deposit_percentage: Number(depositPct),
          usd_to_cop_rate: Number(fxRate),
          consultation_hours_cot: {
            days: consultDays,
            start: consultStart,
            end: consultEnd,
          },
          consultation_duration_minutes: Number(slotDuration),
          default_meeting_url: meetingUrl.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save settings.");
      await onReload();
      setFeedback("Studio settings & USD→COP rate saved.");
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  };

  const handleFetchLiveFx = async () => {
    setFetchingFx(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/exchange-rate/live");
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Unable to fetch live FX.");
      setFxRate(json.rate);
      setFeedback(
        `Live USD→COP fetched (${json.rate.toLocaleString()} COP). Click "Save Studio Settings" to apply.`
      );
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "FX fetch failed.");
    } finally {
      setFetchingFx(false);
    }
  };

  const handleAddBlackout = async () => {
    if (!blackoutDate) return;
    setAddingBlackout(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/blackouts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          blocked_date: blackoutDate,
          artist_id: blackoutArtistId || null,
          reason: blackoutReason.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Unable to add blackout.");
      setBlackoutDate("");
      setBlackoutReason("");
      await onReload();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Blackout failed.");
    } finally {
      setAddingBlackout(false);
    }
  };

  const handleRemoveBlackout = async (id: string) => {
    await fetch(`/api/admin/blackouts/${id}`, { method: "DELETE" });
    await onReload();
  };

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      {/* Settings Column */}
      <div className="space-y-6 rounded-2xl border border-white/10 bg-surface p-6 lg:col-span-7">
        <h2 className="font-serif text-2xl font-semibold text-ivory">
          Calendar Capacity, Consultation Hours & Exchange Rate
        </h2>

        {feedback && (
          <div className="rounded-lg border border-gold/40 bg-gold/10 px-4 py-3 text-xs text-gold-light">
            {feedback}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2 text-xs">
          <div>
            <label className="block text-stone">
              USD → COP Exchange Rate (Wompi)
            </label>
            <div className="mt-1 flex gap-2">
              <input
                type="number"
                value={fxRate}
                onChange={(e) => setFxRate(Number(e.target.value))}
                className="w-full rounded-lg border border-white/15 bg-obsidian px-3 py-2 font-mono text-gold"
              />
              <button
                type="button"
                disabled={fetchingFx}
                onClick={handleFetchLiveFx}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/15 bg-obsidian px-3 py-2 text-ivory hover:border-gold"
              >
                {fetchingFx ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                Live Rate
              </button>
            </div>
          </div>

          <div>
            <label className="block text-stone">Deposit Percentage (%)</label>
            <input
              type="number"
              value={depositPct}
              onChange={(e) => setDepositPct(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-white/15 bg-obsidian px-3 py-2 font-mono text-ivory"
            />
          </div>

          <div>
            <label className="block text-stone">Minimum Lead Time (Days)</label>
            <input
              type="number"
              value={minLeadDays}
              onChange={(e) => setMinLeadDays(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-white/15 bg-obsidian px-3 py-2 font-mono text-ivory"
            />
          </div>

          <div>
            <label className="block text-stone">
              Max Daily Studio Bookings
            </label>
            <input
              type="number"
              value={maxStudioDaily}
              onChange={(e) => setMaxStudioDaily(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-white/15 bg-obsidian px-3 py-2 font-mono text-ivory"
            />
          </div>

          <div>
            <label className="block text-stone">
              Max Daily Bookings Per Artist
            </label>
            <input
              type="number"
              value={maxArtistDaily}
              onChange={(e) => setMaxArtistDaily(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-white/15 bg-obsidian px-3 py-2 font-mono text-ivory"
            />
          </div>

          <div>
            <label className="block text-stone">
              Consultation Slot Duration (Min)
            </label>
            <input
              type="number"
              value={slotDuration}
              onChange={(e) => setSlotDuration(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-white/15 bg-obsidian px-3 py-2 font-mono text-ivory"
            />
          </div>
        </div>

        <div className="space-y-3 border-t border-white/10 pt-5 text-xs">
          <p className="font-semibold text-ivory">
            Virtual Design Consultation Hours (Bogotá COT / UTC-5)
          </p>
          <div className="flex flex-wrap gap-2">
            {WEEKDAYS.map((wd) => {
              const active = consultDays.includes(wd.val);
              return (
                <button
                  key={wd.val}
                  type="button"
                  onClick={() =>
                    setConsultDays((prev) =>
                      active
                        ? prev.filter((d) => d !== wd.val)
                        : [...prev, wd.val].sort()
                    )
                  }
                  className={`rounded-md px-3 py-1.5 ${
                    active
                      ? "bg-gold text-obsidian font-semibold"
                      : "border border-white/15 bg-obsidian text-stone"
                  }`}
                >
                  {wd.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-stone">Start Time (COT)</label>
              <input
                type="time"
                value={consultStart}
                onChange={(e) => setConsultStart(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/15 bg-obsidian px-3 py-2 text-ivory"
              />
            </div>
            <div>
              <label className="block text-stone">End Time (COT)</label>
              <input
                type="time"
                value={consultEnd}
                onChange={(e) => setConsultEnd(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/15 bg-obsidian px-3 py-2 text-ivory"
              />
            </div>
          </div>

          <div>
            <label className="block text-stone">
              Default Video Meeting URL (included in .ics invites)
            </label>
            <input
              type="url"
              value={meetingUrl}
              onChange={(e) => setMeetingUrl(e.target.value)}
              className="mt-1 w-full rounded-lg border border-white/15 bg-obsidian px-3 py-2 text-ivory"
            />
          </div>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={handleSaveSettings}
          className="inline-flex items-center gap-2 rounded-lg bg-gold px-5 py-2.5 text-xs font-semibold text-obsidian hover:bg-gold-light"
        >
          {saving ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Save className="h-3.5 w-3.5" />
          )}
          Save Studio Settings
        </button>
      </div>

      {/* Blackout Dates Column */}
      <div className="space-y-5 rounded-2xl border border-white/10 bg-surface p-6 lg:col-span-5">
        <h2 className="font-serif text-2xl font-semibold text-ivory">
          Blackout Dates
        </h2>
        <div className="space-y-3 rounded-xl border border-white/10 bg-obsidian p-4 text-xs">
          <div>
            <label className="block text-stone">Blocked Date</label>
            <input
              type="date"
              value={blackoutDate}
              onChange={(e) => setBlackoutDate(e.target.value)}
              className="mt-1 w-full rounded-lg border border-white/15 bg-surface px-3 py-2 text-ivory"
            />
          </div>
          <div>
            <label className="block text-stone">Scope</label>
            <select
              value={blackoutArtistId}
              onChange={(e) => setBlackoutArtistId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-white/15 bg-surface px-3 py-2 text-ivory"
            >
              <option value="">Entire Studio (All Artists + Consults)</option>
              {artists.map((a) => (
                <option key={a.id} value={a.id}>
                  Artist Only: {a.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-stone">Reason (optional)</label>
            <input
              type="text"
              value={blackoutReason}
              onChange={(e) => setBlackoutReason(e.target.value)}
              placeholder="e.g., Convention travel / Holiday"
              className="mt-1 w-full rounded-lg border border-white/15 bg-surface px-3 py-2 text-ivory"
            />
          </div>
          <button
            type="button"
            disabled={addingBlackout || !blackoutDate}
            onClick={handleAddBlackout}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-gold px-4 py-2 font-semibold text-obsidian hover:bg-gold-light disabled:opacity-50"
          >
            {addingBlackout ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Plus className="h-3.5 w-3.5" />
            )}
            Block Date
          </button>
        </div>

        <div className="max-h-80 space-y-2 overflow-y-auto text-xs">
          {blackouts.length === 0 ? (
            <p className="text-stone">No blackout dates configured.</p>
          ) : (
            blackouts.map((b) => (
              <div
                key={b.id}
                className="flex items-center justify-between rounded-lg border border-white/10 bg-obsidian px-3.5 py-2.5"
              >
                <div>
                  <p className="font-mono font-semibold text-ivory">
                    {b.blocked_date}
                  </p>
                  <p className="text-[11px] text-stone">
                    {b.artist_id
                      ? `Artist: ${artistMap.get(b.artist_id) || "Specific"}`
                      : "Studio-Wide"}{" "}
                    {b.reason ? `· ${b.reason}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveBlackout(b.id)}
                  className="rounded p-1.5 text-red-300 hover:bg-red-500/15"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
