"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, Star } from "lucide-react";
import { PosterArtwork } from "@/components/PosterArtwork";
import { TitleDetailModal } from "@/components/TitleDetailModal";
import { cn, WATCH_STATUS_META } from "@/lib/utils";

const TABS = ["ALL", "WANT_TO_WATCH", "WATCHING", "WATCHED", "ON_HOLD", "DROPPED"];

export default function WatchlistPage() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [progress, setProgress] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [groups, setGroups] = useState<any[]>([]);
  const [tab, setTab] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [selectedTitleId, setSelectedTitleId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [pRes, gRes] = await Promise.all([
        fetch("/api/profile"),
        fetch("/api/groups"),
      ]);
      if (pRes.ok) {
        const json = await pRes.json();
        setProgress(json.progress ?? []);
      }
      if (gRes.ok) {
        const gJson = await gRes.json();
        setGroups(gJson.groups ?? []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered =
    tab === "ALL" ? progress : progress.filter((p) => p.status === tab);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-2.5">
            <Bookmark className="w-7 h-7 text-violet-400" /> My Watchlist
          </h1>
          <p className="text-sm text-[var(--muted)]">
            Track your personal progress across movies, TV shows, anime, and documentaries.
          </p>
        </div>
        <Link
          href="/discover"
          className="px-4 py-2 rounded-xl text-sm font-semibold gradient-btn text-white text-center"
        >
          + Add Titles
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => {
          const count =
            t === "ALL" ? progress.length : progress.filter((p) => p.status === t).length;
          return (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={cn(
                "px-3.5 py-1.5 rounded-full text-xs font-medium border transition",
                tab === t
                  ? "bg-violet-600/25 border-violet-500/40 text-violet-200"
                  : "border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)]"
              )}
            >
              {t === "ALL" ? "All" : WATCH_STATUS_META[t]?.label} ({count})
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-4 animate-pulse">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="aspect-[2/3] rounded-xl bg-[var(--surface)]" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-12 rounded-2xl glass-panel text-center space-y-2">
          <p className="font-semibold">Nothing in this list yet</p>
          <p className="text-sm text-[var(--muted)]">
            Browse Discover to track titles as Want to Watch, Watching, or Watched.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {filtered.map((item) => (
            <button
              key={item.id}
              onClick={() => setSelectedTitleId(item.title.id)}
              className="text-left space-y-2 focus:outline-none"
            >
              <PosterArtwork
                title={item.title.title}
                contentType={item.title.contentType}
                releaseYear={item.title.releaseYear}
                rating={item.title.rating}
                posterUrl={item.title.posterUrl}
                accentFrom={item.title.accentFrom}
                accentTo={item.title.accentTo}
                badgeText={WATCH_STATUS_META[item.status]?.label}
              />
              {item.personalRating && (
                <p className="text-xs text-amber-400 font-semibold flex items-center gap-1">
                  <Star className="w-3 h-3 fill-amber-400" /> My rating: {item.personalRating}/10
                </p>
              )}
            </button>
          ))}
        </div>
      )}

      <TitleDetailModal
        titleId={selectedTitleId}
        onClose={() => setSelectedTitleId(null)}
        groups={groups}
        onUpdated={load}
      />
    </div>
  );
}
