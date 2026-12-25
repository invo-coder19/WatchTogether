"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ThumbsUp,
  ThumbsDown,
  Sparkles,
  Users,
  Calendar,
  Plus,
  Shuffle,
  Copy,
  Trash2,
  FolderPlus,
  Check,
  Radio,
  Gem,
  Zap,
  Heart,
  Crown,
} from "lucide-react";
import { PosterArtwork } from "@/components/PosterArtwork";
import { TitleDetailModal } from "@/components/TitleDetailModal";
import { InterestOverlapChart } from "@/components/InterestOverlapChart";
import { useToast } from "@/components/ToastProvider";
import {
  cn,
  formatRelativeTime,
  parseJsonArray,
  WATCH_STATUS_META,
} from "@/lib/utils";

type GroupTab =
  | "watchlist"
  | "suggestions"
  | "ai"
  | "roulette"
  | "parties"
  | "members"
  | "activity";

export default function GroupDetailPage() {
  const params = useParams<{ id: string }>();
  const groupId = params.id;
  const router = useRouter();
  const { toast } = useToast();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [group, setGroup] = useState<any>(null);
  const [myRole, setMyRole] = useState<string | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [progressRecords, setProgressRecords] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [aiData, setAiData] = useState<any>(null);
  const [aiMode, setAiMode] = useState<"PERFECT_MATCH" | "TASTE_CLASH" | "HIDDEN_GEM" | "GROUP_DECISION">("PERFECT_MATCH");
  const [tab, setTab] = useState<GroupTab>("watchlist");
  const [loading, setLoading] = useState(true);
  const [liveConnected, setLiveConnected] = useState(false);
  const [selectedTitleId, setSelectedTitleId] = useState<string | null>(null);

  // Forms state
  const [newCatName, setNewCatName] = useState("");
  const [newCatEmoji, setNewCatEmoji] = useState("🎬");
  const [sortBy, setSortBy] = useState<"votes" | "newest">("votes");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [allCatalog, setAllCatalog] = useState<any[]>([]);
  const [partyTitleId, setPartyTitleId] = useState("");
  const [partyName, setPartyName] = useState("");
  const [partyDate, setPartyDate] = useState("");
  const [partyLocation, setPartyLocation] = useState("Discord Screening Room");
  // Roulette state
  const [rouletteGenre, setRouletteGenre] = useState("ALL");
  const [rouletteMaxRuntime, setRouletteMaxRuntime] = useState(0);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [roulettePick, setRoulettePick] = useState<any>(null);
  const [spinning, setSpinning] = useState(false);

  const loadGroup = async () => {
    const res = await fetch(`/api/groups/${groupId}`);
    if (res.ok) {
      const json = await res.json();
      setGroup(json.group);
      setMyRole(json.myRole);
      setProgressRecords(json.progressRecords ?? []);
    } else if (res.status === 403) {
      toast("This group is private", "error");
      router.push("/groups");
    }
    setLoading(false);
  };

  const loadAi = async (mode = aiMode) => {
    const res = await fetch(`/api/groups/${groupId}/recommendations?mode=${mode}`);
    if (res.ok) setAiData(await res.json());
  };

  useEffect(() => {
    loadGroup();
    loadAi("PERFECT_MATCH");
    fetch("/api/titles")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.titles) {
          setAllCatalog(d.titles);
          setPartyTitleId(d.titles[0]?.id ?? "");
        }
      });

    // Real-time SSE collaboration stream
    const es = new EventSource(`/api/groups/${groupId}/events`);
    es.onopen = () => setLiveConnected(true);
    es.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type && msg.type !== "CONNECTED") {
          loadGroup();
        }
      } catch {
        // ignore ping
      }
    };
    es.onerror = () => setLiveConnected(false);

    return () => es.close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupId]);

  useEffect(() => {
    loadAi(aiMode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aiMode]);

  const sortedSuggestions = useMemo(() => {
    if (!group?.suggestions) return [];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const mapped = group.suggestions.map((s: any) => ({
      ...s,
      score: (s.votes ?? []).reduce((sum: number, v: { value: number }) => sum + v.value, 0),
    }));
    if (sortBy === "votes") {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return mapped.sort((a: any, b: any) => b.score - a.score);
    }
    return mapped;
  }, [group?.suggestions, sortBy]);

  const getCompletion = (titleId: string) => {
    const memberCount = Math.max(group?.members?.length ?? 1, 1);
    const records = progressRecords.filter((p) => p.titleId === titleId);
    const watched = records.filter((p) => p.status === "WATCHED");
    return {
      pct: Math.round((watched.length / memberCount) * 100),
      watchedCount: watched.length,
      memberCount,
      records,
    };
  };

  const handleVote = async (suggestionId: string, value: 1 | -1) => {
    const res = await fetch(`/api/suggestions/${suggestionId}/vote`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ value }),
    });
    if (res.ok) {
      loadGroup();
      toast(value === 1 ? "Upvoted!" : "Downvoted");
    }
  };

  const createCategory = async () => {
    if (!newCatName.trim()) return;
    const res = await fetch(`/api/groups/${groupId}/categories`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newCatName.trim(), emoji: newCatEmoji }),
    });
    if (res.ok) {
      setNewCatName("");
      toast("Category created!");
      loadGroup();
    } else {
      const err = await res.json().catch(() => ({}));
      toast(err.error || "Could not create category", "error");
    }
  };

  const toggleFollowCategory = async (categoryId: string) => {
    const res = await fetch(`/api/groups/${groupId}/categories/${categoryId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "TOGGLE_FOLLOW" }),
    });
    if (res.ok) {
      const d = await res.json();
      toast(d.following ? "Following category" : "Unfollowed category");
      loadGroup();
    }
  };

  const createInvite = async () => {
    const res = await fetch(`/api/groups/${groupId}/invitations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ maxUses: 15, expiresInDays: 14 }),
    });
    if (res.ok) {
      toast("New invitation code generated!");
      loadGroup();
    }
  };

  const copyInvite = (code: string) => {
    navigator.clipboard.writeText(code);
    toast(`Copied invite code: ${code}`);
  };

  const createParty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!partyTitleId || !partyName.trim() || !partyDate) return;
    const res = await fetch(`/api/groups/${groupId}/watch-parties`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        titleId: partyTitleId,
        name: partyName.trim(),
        proposedDate: new Date(partyDate).toISOString(),
        locationType: "ONLINE",
        locationNote: partyLocation,
      }),
    });
    if (res.ok) {
      setPartyName("");
      toast("Watch Party proposed!");
      loadGroup();
    } else {
      toast("Failed to create watch party", "error");
    }
  };

  const rsvpParty = async (partyId: string, status: "GOING" | "MAYBE" | "DECLINED") => {
    const res = await fetch(`/api/watch-parties/${partyId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "RSVP", status }),
    });
    if (res.ok) {
      toast(`RSVP set to ${status}`);
      loadGroup();
    }
  };

  const votePartyDate = async (partyId: string, optionId: string) => {
    const res = await fetch(`/api/watch-parties/${partyId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "VOTE_DATE", optionId }),
    });
    if (res.ok) loadGroup();
  };

  const spinRoulette = (blindMode = false) => {
    const poolSource =
      blindMode && group?.categories?.length
        ? // eslint-disable-next-line @typescript-eslint/no-explicit-any
          group.categories.flatMap((c: any) => c.titles.map((ct: any) => ct.title))
        : (aiData?.recommendations ?? []).map((r: { title: unknown }) => r.title);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let candidates = poolSource.filter((t: any) => {
      if (!t) return false;
      const gList = Array.isArray(t.genres) ? t.genres : parseJsonArray<string>(t.genres);
      if (rouletteGenre !== "ALL" && !gList.includes(rouletteGenre)) return false;
      if (rouletteMaxRuntime > 0 && t.runtimeMinutes && t.runtimeMinutes > rouletteMaxRuntime) {
        return false;
      }
      return true;
    });

    if (candidates.length === 0) candidates = allCatalog;
    if (candidates.length === 0) return;

    setSpinning(true);
    let ticks = 0;
    const interval = setInterval(() => {
      const idx = Math.floor(Math.random() * candidates.length);
      setRoulettePick(candidates[idx]);
      ticks++;
      if (ticks >= 10) {
        clearInterval(interval);
        setSpinning(false);
        toast(blindMode ? "Blind Pick locked in!" : "Watch Roulette chose your night!");
      }
    }, 90);
  };

  const deleteGroup = async () => {
    if (!confirm("Delete this group and all its collections?")) return;
    const res = await fetch(`/api/groups/${groupId}`, { method: "DELETE" });
    if (res.ok) {
      toast("Group deleted");
      router.push("/groups");
    }
  };

  if (loading || !group) {
    return <div className="h-64 rounded-2xl bg-[var(--surface)] animate-pulse" />;
  }

  const TABS: Array<{ key: GroupTab; label: string }> = [
    { key: "watchlist", label: "Watchlist & Categories" },
    { key: "suggestions", label: `Suggestions (${group.suggestions.length})` },
    { key: "ai", label: "AI & Overlap" },
    { key: "roulette", label: "Blind Pick & Roulette" },
    { key: "parties", label: `Watch Parties (${group.watchParties.length})` },
    { key: "members", label: `Members (${group.members.length})` },
    { key: "activity", label: "Activity" },
  ];

  return (
    <div className="space-y-6">
      {/* Group Header */}
      <div
        className="relative overflow-hidden rounded-3xl p-6 sm:p-8 border border-[var(--border-strong)]"
        style={{
          background: `linear-gradient(135deg, ${group.accentColor}28 0%, var(--surface) 60%, var(--bg) 100%)`,
        }}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-[var(--surface-elevated)] border border-[var(--border)]">
                {group.visibility}
              </span>
              {liveConnected && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/25">
                  <Radio className="w-2.5 h-2.5 animate-pulse" /> Live Sync
                </span>
              )}
              {aiData?.overlap?.compatibilityScore && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-violet-500/20 text-violet-300 border border-violet-500/30">
                  <Heart className="w-2.5 h-2.5" /> {aiData.overlap.compatibilityScore}% Compatibility
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">{group.name}</h1>
            <p className="text-sm text-[var(--muted)] max-w-2xl">
              {group.description || "Shared collaborative watchlist and decision hub."}
            </p>
          </div>
          <button
            onClick={() => {
              setTab("ai");
              setAiMode("GROUP_DECISION");
            }}
            className="px-5 py-2.5 rounded-xl text-sm font-semibold gradient-btn text-white inline-flex items-center gap-2 shrink-0"
          >
            <Sparkles className="w-4 h-4" /> Group Watch Decision
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-2 border-b border-[var(--border)]">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              "px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap transition",
              tab === t.key
                ? "bg-violet-600/25 text-violet-200 border border-violet-500/35"
                : "text-[var(--muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-hover)] border border-transparent"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: WATCHLIST & CATEGORIES */}
      {tab === "watchlist" && (
        <div className="space-y-8">
          <div className="p-4 rounded-2xl glass-panel flex flex-col sm:flex-row gap-2.5">
            <input
              value={newCatEmoji}
              onChange={(e) => setNewCatEmoji(e.target.value)}
              className="w-16 text-center px-2 py-2 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border)]"
              maxLength={2}
            />
            <input
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && createCategory()}
              placeholder="Create custom category (e.g. Horror Nights, Must Watch Before Graduation)..."
              className="flex-1 px-3.5 py-2 rounded-xl text-sm bg-[var(--surface-elevated)] border border-[var(--border)]"
            />
            <button
              onClick={createCategory}
              className="px-4 py-2 rounded-xl text-sm font-semibold gradient-btn text-white inline-flex items-center justify-center gap-1.5"
            >
              <FolderPlus className="w-4 h-4" /> Add Category
            </button>
          </div>

          {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
          {group.categories.map((cat: any) => (
            <section key={cat.id} className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold flex items-center gap-2">
                    <span>{cat.emoji}</span> {cat.name}
                    <span className="text-xs font-normal text-[var(--muted)]">
                      ({cat.titles.length})
                    </span>
                  </h2>
                  {cat.description && (
                    <p className="text-xs text-[var(--muted)]">{cat.description}</p>
                  )}
                </div>
                <button
                  onClick={() => toggleFollowCategory(cat.id)}
                  className="px-3 py-1 rounded-full text-xs border border-[var(--border)] hover:bg-[var(--surface-hover)] transition"
                >
                  Follow
                </button>
              </div>

              {cat.titles.length === 0 ? (
                <div className="p-6 rounded-2xl glass-panel text-xs text-[var(--muted)] text-center">
                  No titles in this category yet. Click any title in Discover to add it!
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                  {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                  {cat.titles.map((ct: any) => {
                    const comp = getCompletion(ct.title.id);
                    return (
                      <button
                        key={ct.id}
                        onClick={() => setSelectedTitleId(ct.title.id)}
                        className="text-left space-y-2 focus:outline-none"
                      >
                        <PosterArtwork
                          title={ct.title.title}
                          contentType={ct.title.contentType}
                          releaseYear={ct.title.releaseYear}
                          rating={ct.title.rating}
                          posterUrl={ct.title.posterUrl}
                          accentFrom={ct.title.accentFrom}
                          accentTo={ct.title.accentTo}
                          isHiddenGem={ct.title.isHiddenGem}
                        />
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[10px] text-[var(--muted)]">
                            <span>
                              {comp.watchedCount}/{comp.memberCount} watched
                            </span>
                            <span>{comp.pct}%</span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-[var(--surface-hover)] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-violet-500 to-emerald-400 transition-all"
                              style={{ width: `${comp.pct}%` }}
                            />
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          ))}
        </div>
      )}

      {/* TAB 2: SUGGESTIONS & VOTING */}
      {tab === "suggestions" && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-lg">Group Suggestions & Voting</h2>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "votes" | "newest")}
              className="px-3 py-1.5 rounded-lg text-xs bg-[var(--surface)] border border-[var(--border)]"
            >
              <option value="votes">Sort: Most Popular</option>
              <option value="newest">Sort: Newest</option>
            </select>
          </div>

          <div className="space-y-3">
            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
            {sortedSuggestions.map((s: any) => {
              const comp = getCompletion(s.title.id);
              return (
                <div
                  key={s.id}
                  className="flex flex-col sm:flex-row gap-4 p-4 rounded-2xl glass-panel hover:border-[var(--border-strong)] transition"
                >
                  {/* Vote column */}
                  <div className="flex sm:flex-col items-center justify-center gap-1.5 sm:w-14 shrink-0">
                    <button
                      onClick={() => handleVote(s.id, 1)}
                      className="p-2 rounded-lg bg-[var(--surface-elevated)] hover:bg-emerald-500/20 hover:text-emerald-400 transition"
                    >
                      <ThumbsUp className="w-4 h-4" />
                    </button>
                    <span className="font-bold text-sm">
                      {s.score > 0 ? `+${s.score}` : s.score}
                    </span>
                    <button
                      onClick={() => handleVote(s.id, -1)}
                      className="p-2 rounded-lg bg-[var(--surface-elevated)] hover:bg-rose-500/20 hover:text-rose-400 transition"
                    >
                      <ThumbsDown className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    onClick={() => setSelectedTitleId(s.title.id)}
                    className="w-20 shrink-0 hidden sm:block"
                  >
                    <PosterArtwork
                      title={s.title.title}
                      contentType={s.title.contentType}
                      accentFrom={s.title.accentFrom}
                      accentTo={s.title.accentTo}
                      compact
                    />
                  </button>

                  <div className="flex-1 space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => setSelectedTitleId(s.title.id)}
                        className="font-bold text-base hover:text-violet-300 transition text-left"
                      >
                        {s.title.title}
                      </button>
                      <span className="text-xs text-[var(--muted)]">{s.title.releaseYear}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-violet-500/15 text-violet-300 border border-violet-500/25">
                        {s.status}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--muted)]">
                      Suggested by <span className="text-[var(--fg)] font-medium">{s.author.name}</span>{" "}
                      · {comp.watchedCount}/{comp.memberCount} watched
                    </p>
                    {s.pitch && (
                      <p className="text-sm text-[var(--fg)]/85 italic">&ldquo;{s.pitch}&rdquo;</p>
                    )}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {comp.records.map((r: { id: string; status: string; user: { name: string } }) => (
                        <span
                          key={r.id}
                          className={`text-[10px] px-2 py-0.5 rounded-full border ${WATCH_STATUS_META[r.status]?.bg} ${WATCH_STATUS_META[r.status]?.color}`}
                        >
                          {r.user.name.split(" ")[0]}: {WATCH_STATUS_META[r.status]?.label}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: AI & INTEREST OVERLAP ANALYZER */}
      {tab === "ai" && (
        <div className="space-y-8">
          <div className="flex flex-wrap gap-2">
            {[
              { key: "PERFECT_MATCH", label: "Perfect Match", icon: Sparkles },
              { key: "GROUP_DECISION", label: "Group Watch Decision", icon: Crown },
              { key: "TASTE_CLASH", label: "Taste Clash Bridges", icon: Zap },
              { key: "HIDDEN_GEM", label: "Hidden Gems", icon: Gem },
            ].map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setAiMode(key as typeof aiMode)}
                className={cn(
                  "inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold border transition",
                  aiMode === key
                    ? "bg-gradient-to-r from-violet-600 to-blue-600 text-white border-transparent shadow"
                    : "border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)]"
                )}
              >
                <Icon className="w-3.5 h-3.5" /> {label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
            {(aiData?.recommendations ?? []).slice(0, 6).map((rec: any) => (
              <div
                key={rec.titleId}
                onClick={() => setSelectedTitleId(rec.titleId)}
                className="cursor-pointer flex gap-4 p-4 rounded-2xl glass-panel hover:border-violet-500/40 transition"
              >
                <div className="w-20 shrink-0">
                  <PosterArtwork
                    title={rec.title.title}
                    contentType={rec.title.contentType}
                    accentFrom={rec.title.accentFrom}
                    accentTo={rec.title.accentTo}
                    badgeText={`${rec.score}%`}
                    compact
                  />
                </div>
                <div className="flex-1 space-y-1.5 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold text-sm truncate">{rec.title.title}</h3>
                    <span className="text-xs font-extrabold text-violet-300 shrink-0">
                      {rec.score}% Match
                    </span>
                  </div>
                  <p className="text-xs text-[var(--fg)]/80 leading-relaxed">{rec.explanation}</p>
                  <div className="flex flex-wrap gap-1.5 text-[10px] text-[var(--muted)] pt-1">
                    <span>Genre: {rec.breakdown.genreOverlap}/35</span>
                    <span>·</span>
                    <span>Rating: {rec.breakdown.ratingFit}/25</span>
                    <span>·</span>
                    <span>Unwatched: {rec.breakdown.unwatchedBonus}/20</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Interest Overlap Analyzer */}
          <div className="space-y-4">
            <h3 className="text-lg font-bold">Interest Overlap Analyzer</h3>
            <InterestOverlapChart overlap={aiData?.overlap} />

            {aiData?.overlap?.bridgeGenres?.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                {aiData.overlap.bridgeGenres.map((b: any) => (
                  <div key={b.genre} className="p-4 rounded-2xl glass-panel space-y-1">
                    <p className="text-xs font-semibold text-pink-300">Bridge Combo</p>
                    <h4 className="font-bold text-sm">{b.genre}</h4>
                    <p className="text-xs text-[var(--muted)]">{b.reason}</p>
                  </div>
                ))}
              </div>
            )}

            {aiData?.overlap?.memberSimilarities?.length > 0 && (
              <div className="p-5 rounded-2xl glass-panel space-y-3">
                <h4 className="font-semibold text-sm">Taste Similarity Pairs</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                  {aiData.overlap.memberSimilarities.map((pair: any) => (
                    <div
                      key={`${pair.aName}-${pair.bName}`}
                      className="p-3 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border)] flex items-center justify-between"
                    >
                      <div>
                        <p className="text-xs font-semibold">
                          {pair.aName} &amp; {pair.bName}
                        </p>
                        <p className="text-[10px] text-[var(--muted)]">
                          {pair.sharedGenres.slice(0, 3).join(", ") || "Opposite tastes!"}
                        </p>
                      </div>
                      <span className="text-sm font-bold text-blue-400">{pair.similarity}%</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: BLIND PICK & WATCH ROULETTE */}
      {tab === "roulette" && (
        <div className="p-6 sm:p-10 rounded-3xl glass-panel text-center space-y-6">
          <div className="space-y-2 max-w-xl mx-auto">
            <h2 className="text-2xl font-extrabold">Blind Pick &amp; Watch Roulette</h2>
            <p className="text-sm text-[var(--muted)]">
              Can&apos;t agree on what to watch? Let fate break the tie — weighted by your
              group&apos;s tastes and optional filters.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <select
              value={rouletteGenre}
              onChange={(e) => setRouletteGenre(e.target.value)}
              className="px-3.5 py-2 rounded-xl text-sm bg-[var(--surface-elevated)] border border-[var(--border)]"
            >
              <option value="ALL">Any Genre</option>
              <option value="Sci-Fi">Sci-Fi</option>
              <option value="Thriller">Thriller</option>
              <option value="Comedy">Comedy</option>
              <option value="Drama">Drama</option>
              <option value="Animation">Animation</option>
              <option value="Horror">Horror</option>
              <option value="Mystery">Mystery</option>
            </select>
            <select
              value={rouletteMaxRuntime}
              onChange={(e) => setRouletteMaxRuntime(Number(e.target.value))}
              className="px-3.5 py-2 rounded-xl text-sm bg-[var(--surface-elevated)] border border-[var(--border)]"
            >
              <option value={0}>Any Runtime</option>
              <option value={100}>Under 100 min</option>
              <option value={120}>Under 2 hours</option>
              <option value={150}>Under 2.5 hours</option>
            </select>
          </div>

          <div className="flex flex-wrap justify-center gap-3">
            <button
              onClick={() => spinRoulette(false)}
              disabled={spinning}
              className="px-6 py-3 rounded-xl text-sm font-semibold gradient-btn text-white inline-flex items-center gap-2"
            >
              <Shuffle className={cn("w-4 h-4", spinning && "animate-spin")} />
              Spin Watch Roulette
            </button>
            <button
              onClick={() => spinRoulette(true)}
              disabled={spinning}
              className="px-6 py-3 rounded-xl text-sm font-semibold glass-elevated hover:bg-[var(--surface-hover)] transition inline-flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-amber-400" />
              Blind Pick from Watchlist
            </button>
          </div>

          {roulettePick && (
            <div className="max-w-sm mx-auto pt-4 space-y-3">
              <button
                onClick={() => setSelectedTitleId(roulettePick.id)}
                className="w-52 mx-auto block"
              >
                <PosterArtwork
                  title={roulettePick.title}
                  contentType={roulettePick.contentType}
                  releaseYear={roulettePick.releaseYear}
                  rating={roulettePick.rating}
                  accentFrom={roulettePick.accentFrom}
                  accentTo={roulettePick.accentTo}
                  badgeText="Winner!"
                />
              </button>
              <p className="text-xs text-[var(--muted)] line-clamp-2">{roulettePick.overview}</p>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: WATCH PARTY PLANNER */}
      {tab === "parties" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form onSubmit={createParty} className="p-5 rounded-2xl glass-panel space-y-3 h-fit">
            <h3 className="font-bold text-base flex items-center gap-2">
              <Calendar className="w-4 h-4 text-emerald-400" /> Propose Watch Party
            </h3>
            <input
              required
              value={partyName}
              onChange={(e) => setPartyName(e.target.value)}
              placeholder="Party name (e.g. Friday Thriller Night)"
              className="w-full px-3 py-2 rounded-xl text-sm bg-[var(--surface-elevated)] border border-[var(--border)]"
            />
            <select
              value={partyTitleId}
              onChange={(e) => setPartyTitleId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-sm bg-[var(--surface-elevated)] border border-[var(--border)]"
            >
              {allCatalog.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title} ({t.releaseYear})
                </option>
              ))}
            </select>
            <input
              required
              type="datetime-local"
              value={partyDate}
              onChange={(e) => setPartyDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-sm bg-[var(--surface-elevated)] border border-[var(--border)]"
            />
            <input
              value={partyLocation}
              onChange={(e) => setPartyLocation(e.target.value)}
              placeholder="Discord / Living room / Teleparty"
              className="w-full px-3 py-2 rounded-xl text-sm bg-[var(--surface-elevated)] border border-[var(--border)]"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl text-sm font-semibold gradient-btn text-white"
            >
              Propose Night
            </button>
          </form>

          <div className="lg:col-span-2 space-y-4">
            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
            {group.watchParties.map((p: any) => {
              const dateOpts = parseJsonArray<{
                id: string;
                label: string;
                voterIds: string[];
              }>(p.dateOptions);
              return (
                <div key={p.id} className="p-5 rounded-2xl glass-panel space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/25">
                        {p.status}
                      </span>
                      <h3 className="font-bold text-lg mt-1">{p.name}</h3>
                      <p className="text-xs text-[var(--muted)]">
                        Watching <span className="text-[var(--fg)]">{p.title.title}</span> · Hosted
                        by {p.host.name} · {p.locationNote || p.locationType}
                      </p>
                    </div>
                  </div>

                  {dateOpts.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                        Vote on Date
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {dateOpts.map((opt) => (
                          <button
                            key={opt.id}
                            onClick={() => votePartyDate(p.id, opt.id)}
                            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs bg-[var(--surface-elevated)] hover:border-violet-500/40 border border-[var(--border)] transition"
                          >
                            <Check className="w-3.5 h-3.5 text-violet-400" />
                            <span>{opt.label}</span>
                            <span className="px-1.5 py-0.5 rounded-full bg-violet-500/20 text-violet-300 font-bold">
                              {opt.voterIds?.length ?? 0}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border)]">
                    <div className="flex gap-2">
                      {(["GOING", "MAYBE", "DECLINED"] as const).map((st) => (
                        <button
                          key={st}
                          onClick={() => rsvpParty(p.id, st)}
                          className="px-3 py-1 rounded-lg text-xs font-medium border border-[var(--border)] hover:bg-[var(--surface-hover)] transition"
                        >
                          {st === "GOING" ? "Going" : st === "MAYBE" ? "Maybe" : "Decline"}
                        </button>
                      ))}
                    </div>
                    <p className="text-xs text-[var(--muted)]">
                      {p.rsvps.filter((r: { status: string }) => r.status === "GOING").length} going
                      · {p.rsvps.filter((r: { status: string }) => r.status === "MAYBE").length}{" "}
                      maybe
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 6: MEMBERS & INVITES */}
      {tab === "members" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-5 rounded-2xl glass-panel space-y-4">
            <h3 className="font-bold text-base flex items-center gap-2">
              <Users className="w-4 h-4 text-violet-400" /> Members ({group.members.length})
            </h3>
            <div className="space-y-2.5">
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              {group.members.map((m: any) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border)]"
                >
                  <div>
                    <p className="text-sm font-semibold">{m.user.name}</p>
                    <p className="text-xs text-[var(--muted)]">@{m.user.username}</p>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-violet-500/15 text-violet-300 border border-violet-500/25">
                    {m.role}
                  </span>
                </div>
              ))}
            </div>
            {myRole === "ADMIN" && (
              <button
                onClick={deleteGroup}
                className="inline-flex items-center gap-1.5 text-xs text-rose-400 hover:underline pt-2"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete Group
              </button>
            )}
          </div>

          <div className="p-5 rounded-2xl glass-panel space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base">Invitation Codes</h3>
              {(myRole === "ADMIN" || myRole === "MODERATOR") && (
                <button
                  onClick={createInvite}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold gradient-btn text-white inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> New Code
                </button>
              )}
            </div>
            <div className="space-y-2.5">
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              {group.invitations.map((inv: any) => (
                <div
                  key={inv.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border)]"
                >
                  <div>
                    <p className="font-mono font-bold text-sm tracking-widest text-violet-300">
                      {inv.code}
                    </p>
                    <p className="text-[11px] text-[var(--muted)]">
                      {inv.uses}/{inv.maxUses} used · expires{" "}
                      {new Date(inv.expiresAt).toLocaleDateString()}
                    </p>
                  </div>
                  <button
                    onClick={() => copyInvite(inv.code)}
                    className="p-2 rounded-lg hover:bg-[var(--surface-hover)] text-[var(--muted)] hover:text-[var(--fg)]"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 7: ACTIVITY FEED */}
      {tab === "activity" && (
        <div className="p-5 rounded-2xl glass-panel space-y-3">
          {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
          {group.activityLogs.map((log: any) => (
            <div
              key={log.id}
              className="flex items-start justify-between gap-4 py-2.5 border-b border-[var(--border)] last:border-0 text-sm"
            >
              <div>
                <span className="font-semibold">{log.user.name}</span>{" "}
                <span className="text-[var(--muted)]">{log.summary}</span>
              </div>
              <span className="text-xs text-[var(--muted)] shrink-0">
                {formatRelativeTime(log.createdAt)}
              </span>
            </div>
          ))}
        </div>
      )}

      <TitleDetailModal
        titleId={selectedTitleId}
        onClose={() => setSelectedTitleId(null)}
        groups={[{ id: group.id, name: group.name }]}
        activeGroupId={group.id}
        onUpdated={loadGroup}
      />
    </div>
  );
}
