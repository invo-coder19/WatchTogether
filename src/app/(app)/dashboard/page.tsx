"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  TrendingUp,
  Calendar,
  ArrowRight,
  Users,
  Play,
  ThumbsUp,
  Clock,
  FolderKanban,
} from "lucide-react";
import { PosterArtwork } from "@/components/PosterArtwork";
import { TitleDetailModal } from "@/components/TitleDetailModal";
import { formatRelativeTime, WATCH_STATUS_META } from "@/lib/utils";

export default function DashboardPage() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [data, setData] = useState<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [groups, setGroups] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTitleId, setSelectedTitleId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [dashRes, grpRes] = await Promise.all([
        fetch("/api/dashboard"),
        fetch("/api/groups"),
      ]);
      if (dashRes.ok) setData(await dashRes.json());
      if (grpRes.ok) {
        const gJson = await grpRes.json();
        setGroups(gJson.groups ?? []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) {
    return (
      <div className="space-y-8 animate-pulse">
        <div className="h-36 rounded-2xl bg-[var(--surface)]" />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="aspect-[2/3] rounded-xl bg-[var(--surface)]" />
          ))}
        </div>
      </div>
    );
  }

  const user = data?.user;
  const primaryGroup = data?.primaryGroup;

  return (
    <div className="space-y-9">
      {/* Welcome Banner */}
      <section className="relative overflow-hidden rounded-3xl p-6 sm:p-8 border border-[var(--border-strong)] bg-gradient-to-br from-violet-950/70 via-[#151524] to-blue-950/60">
        <div className="absolute -top-20 -right-16 w-72 h-72 rounded-full bg-violet-500/20 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-violet-300">
              Welcome back
            </p>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
              Hey, {user?.name?.split(" ")[0] ?? "Cinephile"}! Ready for movie night?
            </h1>
            <p className="text-sm text-[var(--muted)]">
              {primaryGroup
                ? `You're part of ${data.groupsCount} collaborative group${data.groupsCount === 1 ? "" : "s"}. Check out what's trending in ${primaryGroup.name}.`
                : "Create or join a group to start building shared watchlists and getting AI Perfect Match picks."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            {primaryGroup ? (
              <Link
                href={`/groups/${primaryGroup.id}`}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold gradient-btn text-white inline-flex items-center gap-2"
              >
                <Users className="w-4 h-4" /> Open {primaryGroup.name}
              </Link>
            ) : (
              <Link
                href="/groups"
                className="px-5 py-2.5 rounded-xl text-sm font-semibold gradient-btn text-white inline-flex items-center gap-2"
              >
                <Users className="w-4 h-4" /> Create a Group
              </Link>
            )}
            <Link
              href="/recommendations"
              className="px-5 py-2.5 rounded-xl text-sm font-semibold glass-elevated hover:bg-[var(--surface-hover)] transition inline-flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-violet-400" /> AI Picks
            </Link>
          </div>
        </div>
      </section>

      {/* AI Perfect Match Recommendations */}
      {data?.aiRecommendations?.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-violet-400" /> Perfect Match for{" "}
              <span className="gradient-text">{primaryGroup?.name}</span>
            </h2>
            <Link
              href="/recommendations"
              className="text-xs font-medium text-violet-400 hover:underline inline-flex items-center gap-1"
            >
              Explore all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
            {data.aiRecommendations.map((rec: any) => (
              <button
                key={rec.titleId}
                onClick={() => setSelectedTitleId(rec.titleId)}
                className="text-left group space-y-2 focus:outline-none"
              >
                <PosterArtwork
                  title={rec.title.title}
                  contentType={rec.title.contentType}
                  releaseYear={rec.title.releaseYear}
                  rating={rec.title.rating}
                  posterUrl={rec.title.posterUrl}
                  accentFrom={rec.title.accentFrom}
                  accentTo={rec.title.accentTo}
                  isHiddenGem={rec.isHiddenGem}
                  badgeText={`${rec.score}% Match`}
                />
                <p className="text-[11px] text-[var(--muted)] line-clamp-2 leading-snug">
                  {rec.explanation}
                </p>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Continue Watching */}
      {data?.continueWatching?.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <Play className="w-5 h-5 text-blue-400" /> Continue Watching
            </h2>
            <Link href="/watchlist" className="text-xs text-blue-400 hover:underline">
              View watchlist
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
            {data.continueWatching.map((item: any) => (
              <button
                key={item.id}
                onClick={() => setSelectedTitleId(item.title.id)}
                className="flex items-center gap-4 p-3 rounded-2xl glass-panel hover:border-[var(--border-strong)] text-left transition"
              >
                <div className="w-16 shrink-0">
                  <PosterArtwork
                    title={item.title.title}
                    contentType={item.title.contentType}
                    accentFrom={item.title.accentFrom}
                    accentTo={item.title.accentTo}
                    compact
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <p className="font-semibold text-sm truncate">{item.title.title}</p>
                  <span
                    className={`inline-block text-[10px] font-medium px-2 py-0.5 rounded-full border ${WATCH_STATUS_META.WATCHING.bg} ${WATCH_STATUS_META.WATCHING.color}`}
                  >
                    {item.title.episodeCount
                      ? `Episode ${item.episodesWatched || 1} of ${item.title.episodeCount}`
                      : "In progress"}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Trending Suggestions + Upcoming Watch Parties */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-pink-400" /> Trending in Your Groups
            </h2>
          </div>
          {data?.trendingSuggestions?.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              {data.trendingSuggestions.map((s: any) => (
                <div
                  key={s.id}
                  onClick={() => setSelectedTitleId(s.title.id)}
                  className="cursor-pointer flex gap-3.5 p-3.5 rounded-2xl glass-panel hover:border-[var(--border-strong)] transition"
                >
                  <div className="w-16 shrink-0">
                    <PosterArtwork
                      title={s.title.title}
                      contentType={s.title.contentType}
                      accentFrom={s.title.accentFrom}
                      accentTo={s.title.accentTo}
                      compact
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-semibold text-sm truncate">{s.title.title}</p>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-violet-500/20 text-violet-300 shrink-0">
                        <ThumbsUp className="w-3 h-3" /> {s.score > 0 ? `+${s.score}` : s.score}
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--muted)]">
                      {s.group.name} · suggested by {s.author.name.split(" ")[0]}
                    </p>
                    {s.pitch && (
                      <p className="text-xs text-[var(--fg)]/80 line-clamp-2 italic">
                        &ldquo;{s.pitch}&rdquo;
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 rounded-2xl glass-panel text-center text-sm text-[var(--muted)]">
              No group suggestions yet. Head to Discover to pitch a movie or show!
            </div>
          )}
        </section>

        {/* Upcoming Watch Parties */}
        <section className="space-y-4">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Calendar className="w-5 h-5 text-emerald-400" /> Upcoming Watch Parties
          </h2>
          <div className="space-y-3">
            {data?.upcomingParties?.length > 0 ? (
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              data.upcomingParties.map((p: any) => (
                <Link
                  key={p.id}
                  href={`/groups/${p.group.id}`}
                  className="block p-4 rounded-2xl glass-panel hover:border-[var(--border-strong)] transition space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/25">
                      {p.status}
                    </span>
                    <span className="text-[11px] text-[var(--muted)]">{p.group.name}</span>
                  </div>
                  <h3 className="font-semibold text-sm">{p.name}</h3>
                  <p className="text-xs text-[var(--muted)] flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    {new Date(p.proposedDate).toLocaleString("en-US", {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </p>
                  <p className="text-[11px] text-[var(--muted)]">
                    {p.rsvps.filter((r: { status: string }) => r.status === "GOING").length} going ·{" "}
                    {p.title.title}
                  </p>
                </Link>
              ))
            ) : (
              <div className="p-6 rounded-2xl glass-panel text-center text-xs text-[var(--muted)]">
                No upcoming watch parties scheduled.
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Popular Categories */}
      {data?.popularCategories?.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <FolderKanban className="w-5 h-5 text-amber-400" /> Popular Categories
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
            {data.popularCategories.map((cat: any) => (
              <Link
                key={cat.id}
                href={`/groups/${cat.group.id}`}
                className="p-4 rounded-2xl glass-panel hover:border-[var(--border-strong)] transition flex items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{cat.emoji}</span>
                    <h3 className="font-semibold text-sm truncate">{cat.name}</h3>
                  </div>
                  <p className="text-xs text-[var(--muted)] truncate">
                    {cat.group.name} · {cat._count.titles} titles
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-[var(--muted)] shrink-0" />
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Recently Added + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 space-y-4">
          <h2 className="text-lg font-bold">Recently Added Titles</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
            {data?.recentlyAdded?.slice(0, 4).map((t: any) => (
              <button
                key={t.id}
                onClick={() => setSelectedTitleId(t.id)}
                className="text-left focus:outline-none"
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
                />
              </button>
            ))}
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-lg font-bold">Recent Activity</h2>
          <div className="p-4 rounded-2xl glass-panel space-y-3">
            {data?.recentActivity?.length > 0 ? (
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              data.recentActivity.map((log: any) => (
                <div key={log.id} className="flex items-start gap-2.5 text-xs">
                  <div className="w-2 h-2 rounded-full bg-violet-400 mt-1.5 shrink-0" />
                  <div className="flex-1">
                    <span className="font-semibold">{log.user.name}</span>{" "}
                    <span className="text-[var(--muted)]">{log.summary}</span>
                    <p className="text-[10px] text-[var(--muted)]/80 mt-0.5">
                      {formatRelativeTime(log.createdAt)}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-[var(--muted)] text-center py-4">
                No activity yet. Start tracking or voting!
              </p>
            )}
          </div>
        </section>
      </div>

      <TitleDetailModal
        titleId={selectedTitleId}
        onClose={() => setSelectedTitleId(null)}
        groups={groups}
        activeGroupId={primaryGroup?.id}
        onUpdated={load}
      />
    </div>
  );
}
