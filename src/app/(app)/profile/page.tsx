"use client";

import React, { useEffect, useState } from "react";
import { User, Clock, Film, Star, Users, Save } from "lucide-react";
import { ALL_GENRES, cn, parseJsonArray } from "@/lib/utils";
import { useToast } from "@/components/ToastProvider";

export default function ProfilePage() {
  const { toast } = useToast();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [data, setData] = useState<any>(null);
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [favoriteGenres, setFavoriteGenres] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/profile")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!json) return;
        setData(json);
        setName(json.user.name || "");
        setBio(json.user.bio || "");
        setFavoriteGenres(parseJsonArray<string>(json.user.preferences?.favoriteGenres));
      });
  }, []);

  const toggleGenre = (g: string) => {
    setFavoriteGenres((prev) =>
      prev.includes(g) ? prev.filter((item) => item !== g) : [...prev, g]
    );
  };

  const saveProfile = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, bio, favoriteGenres }),
      });
      if (res.ok) toast("Profile & taste preferences saved!");
      else toast("Failed to save changes", "error");
    } finally {
      setSaving(false);
    }
  };

  if (!data) {
    return <div className="h-64 rounded-2xl bg-[var(--surface)] animate-pulse" />;
  }

  const stats = data.stats;

  return (
    <div className="space-y-8">
      <div className="p-6 sm:p-8 rounded-3xl glass-panel flex flex-col sm:flex-row items-start sm:items-center gap-6">
        <div className="w-20 h-20 rounded-2xl gradient-btn flex items-center justify-center text-2xl font-extrabold text-white shrink-0">
          {(data.user.name || "WT")
            .split(" ")
            .map((p: string) => p[0])
            .join("")
            .slice(0, 2)
            .toUpperCase()}
        </div>
        <div className="space-y-1 flex-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold">{data.user.name}</h1>
          <p className="text-sm text-violet-300">@{data.user.username}</p>
          <p className="text-sm text-[var(--muted)]">{data.user.bio || "Film & show enthusiast"}</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Watched", value: stats.totalWatched, icon: Film, color: "text-emerald-400" },
          { label: "Watch Time", value: `${stats.watchTimeHours}h`, icon: Clock, color: "text-blue-400" },
          { label: "Reviews Written", value: stats.totalReviews, icon: Star, color: "text-amber-400" },
          { label: "Groups Joined", value: stats.groupCount, icon: Users, color: "text-violet-400" },
        ].map((s) => (
          <div key={s.label} className="p-5 rounded-2xl glass-panel space-y-2">
            <s.icon className={`w-5 h-5 ${s.color}`} />
            <p className="text-2xl font-extrabold">{s.value}</p>
            <p className="text-xs text-[var(--muted)]">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Edit Taste Preferences */}
      <div className="p-6 rounded-2xl glass-panel space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-lg flex items-center gap-2">
            <User className="w-5 h-5 text-violet-400" /> Profile &amp; Taste Preferences
          </h2>
          <button
            onClick={saveProfile}
            disabled={saving}
            className="px-4 py-2 rounded-xl text-xs font-semibold gradient-btn text-white inline-flex items-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5" /> {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs text-[var(--muted)]">Display Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl text-sm bg-[var(--surface-elevated)] border border-[var(--border)]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs text-[var(--muted)]">Bio</label>
            <input
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl text-sm bg-[var(--surface-elevated)] border border-[var(--border)]"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-semibold text-[var(--muted)]">
            Favorite Genres (used by AI Perfect Match &amp; Interest Overlap Analyzer)
          </label>
          <div className="flex flex-wrap gap-2">
            {ALL_GENRES.map((g) => {
              const active = favoriteGenres.includes(g);
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => toggleGenre(g)}
                  className={cn(
                    "px-3 py-1.5 rounded-full text-xs font-medium border transition",
                    active
                      ? "bg-violet-600/25 border-violet-500/40 text-violet-200"
                      : "border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)]"
                  )}
                >
                  {g}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Reviews */}
      {data.reviews?.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-bold text-lg">My Reviews</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
            {data.reviews.map((r: any) => (
              <div key={r.id} className="p-4 rounded-2xl glass-panel space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm">{r.title.title}</span>
                  <span className="text-xs font-bold text-amber-400">★ {r.rating}/10</span>
                </div>
                <p className="text-xs text-[var(--muted)] leading-relaxed">{r.body}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
