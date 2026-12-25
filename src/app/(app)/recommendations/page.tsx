"use client";

import React, { useEffect, useState } from "react";
import { Sparkles, Zap, Gem, Crown } from "lucide-react";
import { PosterArtwork } from "@/components/PosterArtwork";
import { InterestOverlapChart } from "@/components/InterestOverlapChart";
import { TitleDetailModal } from "@/components/TitleDetailModal";
import { cn } from "@/lib/utils";

type Mode = "PERFECT_MATCH" | "GROUP_DECISION" | "TASTE_CLASH" | "HIDDEN_GEM";

export default function RecommendationsPage() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [groups, setGroups] = useState<any[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState("");
  const [mode, setMode] = useState<Mode>("PERFECT_MATCH");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedTitleId, setSelectedTitleId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/groups")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const list = d?.groups ?? [];
        setGroups(list);
        if (list[0]) setSelectedGroupId(list[0].id);
        else setLoading(false);
      });
  }, []);

  useEffect(() => {
    if (!selectedGroupId) return;
    setLoading(true);
    fetch(`/api/groups/${selectedGroupId}/recommendations?mode=${mode}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        setData(d);
        setLoading(false);
      });
  }, [selectedGroupId, mode]);

  return (
    <div className="space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-2.5">
            <Sparkles className="w-7 h-7 text-violet-400" /> AI Recommendations
          </h1>
          <p className="text-sm text-[var(--muted)]">
            Collective intelligence powered by your group&apos;s favorite genres, ratings, votes,
            and watch history.
          </p>
        </div>

        {groups.length > 0 && (
          <select
            value={selectedGroupId}
            onChange={(e) => setSelectedGroupId(e.target.value)}
            className="px-4 py-2 rounded-xl text-sm bg-[var(--surface)] border border-[var(--border)]"
          >
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { key: "PERFECT_MATCH", label: "Perfect Match", icon: Sparkles },
          { key: "GROUP_DECISION", label: "Group Watch Decision", icon: Crown },
          { key: "TASTE_CLASH", label: "Taste Clash", icon: Zap },
          { key: "HIDDEN_GEM", label: "Hidden Gems", icon: Gem },
        ].map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setMode(key as Mode)}
            className={cn(
              "inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold border transition",
              mode === key
                ? "bg-gradient-to-r from-violet-600 to-blue-600 text-white border-transparent shadow"
                : "border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)]"
            )}
          >
            <Icon className="w-3.5 h-3.5" /> {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 animate-pulse">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="aspect-[2/3] rounded-xl bg-[var(--surface)]" />
          ))}
        </div>
      ) : groups.length === 0 ? (
        <div className="p-12 rounded-2xl glass-panel text-center text-sm text-[var(--muted)]">
          Join or create a group to unlock collective AI recommendations.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
            {(data?.recommendations ?? []).map((rec: any) => (
              <div
                key={rec.titleId}
                onClick={() => setSelectedTitleId(rec.titleId)}
                className="cursor-pointer flex gap-4 p-4 rounded-2xl glass-panel hover:border-violet-500/40 transition"
              >
                <div className="w-24 shrink-0">
                  <PosterArtwork
                    title={rec.title.title}
                    contentType={rec.title.contentType}
                    rating={rec.title.rating}
                    accentFrom={rec.title.accentFrom}
                    accentTo={rec.title.accentTo}
                    badgeText={`${rec.score}%`}
                    compact
                  />
                </div>
                <div className="flex-1 space-y-2 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold text-base truncate">{rec.title.title}</h3>
                    <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-violet-500/20 text-violet-300 shrink-0">
                      {rec.score}% Match
                    </span>
                  </div>
                  <p className="text-xs text-[var(--fg)]/80 leading-relaxed">{rec.explanation}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {rec.title.genres.slice(0, 3).map((g: string) => (
                      <span
                        key={g}
                        className="px-2 py-0.5 rounded-full text-[10px] bg-[var(--surface-elevated)] border border-[var(--border)]"
                      >
                        {g}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-4 pt-2">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">Interest Overlap Analyzer</h2>
              {data?.overlap?.compatibilityScore && (
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  Group Compatibility: {data.overlap.compatibilityScore}%
                </span>
              )}
            </div>
            <InterestOverlapChart overlap={data?.overlap} />
          </div>
        </>
      )}

      <TitleDetailModal
        titleId={selectedTitleId}
        onClose={() => setSelectedTitleId(null)}
        groups={groups}
        activeGroupId={selectedGroupId}
      />
    </div>
  );
}
