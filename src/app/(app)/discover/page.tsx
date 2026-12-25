"use client";

import React, { useEffect, useState } from "react";
import { Search, Gem, Clock, SlidersHorizontal } from "lucide-react";
import { PosterArtwork } from "@/components/PosterArtwork";
import { TitleDetailModal } from "@/components/TitleDetailModal";
import { ALL_GENRES, cn, WATCH_STATUS_META } from "@/lib/utils";

const TYPE_FILTERS = [
  { key: "ALL", label: "All" },
  { key: "MOVIE", label: "Movies" },
  { key: "TV", label: "TV Shows" },
  { key: "ANIME", label: "Anime" },
  { key: "DOCUMENTARY", label: "Docs" },
];

export default function DiscoverPage() {
  const [query, setQuery] = useState("");
  const [type, setType] = useState("ALL");
  const [genre, setGenre] = useState("ALL");
  const [under2Hours, setUnder2Hours] = useState(false);
  const [hiddenGemOnly, setHiddenGemOnly] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [titles, setTitles] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [progressMap, setProgressMap] = useState<Record<string, any>>({});
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [groups, setGroups] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTitleId, setSelectedTitleId] = useState<string | null>(null);

  const fetchTitles = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      if (type !== "ALL") params.set("type", type);
      if (genre !== "ALL") params.set("genre", genre);
      if (under2Hours) params.set("maxRuntime", "120");
      if (hiddenGemOnly) params.set("hiddenGem", "true");

      const res = await fetch(`/api/titles?${params.toString()}`);
      if (res.ok) {
        const json = await res.json();
        setTitles(json.titles ?? []);
        setProgressMap(json.myProgressMap ?? {});
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetch("/api/groups")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setGroups(d.groups ?? []));
  }, []);

  useEffect(() => {
    const t = setTimeout(fetchTitles, 200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, type, genre, under2Hours, hiddenGemOnly]);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Discover</h1>
        <p className="text-sm text-[var(--muted)]">
          Search movies, TV shows, anime, and documentaries. Click any title to rate, review, or
          suggest it to a group.
        </p>
      </div>

      {/* Filters bar */}
      <div className="p-4 rounded-2xl glass-panel space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title, genre, director, or vibe (e.g. mind-bending, time-loop)..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl text-sm bg-[var(--surface-elevated)] border border-[var(--border)] focus:outline-none focus:border-violet-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {TYPE_FILTERS.map((tf) => (
            <button
              key={tf.key}
              onClick={() => setType(tf.key)}
              className={cn(
                "px-3.5 py-1.5 rounded-full text-xs font-medium border transition",
                type === tf.key
                  ? "bg-violet-600/25 border-violet-500/40 text-violet-200"
                  : "border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)]"
              )}
            >
              {tf.label}
            </button>
          ))}

          <div className="flex items-center gap-1.5 ml-auto flex-wrap">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--muted)]" />
            <select
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              className="px-3 py-1.5 rounded-full text-xs bg-[var(--surface-elevated)] border border-[var(--border)]"
            >
              <option value="ALL">All Genres</option>
              {ALL_GENRES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
            <button
              onClick={() => setUnder2Hours(!under2Hours)}
              className={cn(
                "inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs border transition",
                under2Hours
                  ? "bg-amber-500/20 border-amber-500/40 text-amber-300"
                  : "border-[var(--border)] text-[var(--muted)]"
              )}
            >
              <Clock className="w-3 h-3" /> Under 2h
            </button>
            <button
              onClick={() => setHiddenGemOnly(!hiddenGemOnly)}
              className={cn(
                "inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs border transition",
                hiddenGemOnly
                  ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-300"
                  : "border-[var(--border)] text-[var(--muted)]"
              )}
            >
              <Gem className="w-3 h-3" /> Hidden Gems
            </button>
          </div>
        </div>
      </div>

      {/* Results grid */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 animate-pulse">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="aspect-[2/3] rounded-xl bg-[var(--surface)]" />
          ))}
        </div>
      ) : titles.length === 0 ? (
        <div className="p-12 rounded-2xl glass-panel text-center space-y-2">
          <p className="font-semibold">No matching titles found</p>
          <p className="text-sm text-[var(--muted)]">
            Try clearing a filter or searching with another keyword.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {titles.map((t) => {
            const myStatus = progressMap[t.id]?.status;
            return (
              <button
                key={t.id}
                onClick={() => setSelectedTitleId(t.id)}
                className="text-left space-y-2 group focus:outline-none"
              >
                <PosterArtwork
                  title={t.title}
                  contentType={t.contentType}
                  releaseYear={t.releaseYear}
                  rating={t.rating}
                  posterUrl={t.posterUrl}
                  accentFrom={t.accentFrom}
                  accentTo={t.accentTo}
                  isHiddenGem={t.isHiddenGem}
                  badgeText={myStatus ? WATCH_STATUS_META[myStatus]?.label : undefined}
                />
              </button>
            );
          })}
        </div>
      )}

      <TitleDetailModal
        titleId={selectedTitleId}
        onClose={() => setSelectedTitleId(null)}
        groups={groups}
        onUpdated={fetchTitles}
      />
    </div>
  );
}
