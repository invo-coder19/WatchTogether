"use client";

import React, { useEffect, useState } from "react";
import {
  X,
  Star,
  Clock,
  Play,
  Tv,
  Send,
  Plus,
  Sparkles,
  MessageSquare,
} from "lucide-react";
import { PosterArtwork } from "./PosterArtwork";
import {
  cn,
  formatRelativeTime,
  formatRuntime,
  parseJsonArray,
  WATCH_STATUS_META,
} from "@/lib/utils";
import { useToast } from "./ToastProvider";

interface TitleModalProps {
  titleId: string | null;
  onClose: () => void;
  groups?: Array<{ id: string; name: string }>;
  activeGroupId?: string;
  onUpdated?: () => void;
}

const REACTION_EMOJIS = ["🔥", "❤️", "😂", "🤯", "👍"];

export function TitleDetailModal({
  titleId,
  onClose,
  groups = [],
  activeGroupId,
  onUpdated,
}: TitleModalProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [data, setData] = useState<any>(null);
  const [status, setStatus] = useState("WANT_TO_WATCH");
  const [rating, setRating] = useState<number>(8);
  const [commentBody, setCommentBody] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [reviewBody, setReviewBody] = useState("");
  const [pitch, setPitch] = useState("");
  const [selectedGroup, setSelectedGroup] = useState(activeGroupId || "");

  const load = async (id: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/titles/${id}`);
      if (res.ok) {
        const json = await res.json();
        setData(json);
        if (json.myProgress?.status) setStatus(json.myProgress.status);
        if (json.myProgress?.personalRating) setRating(json.myProgress.personalRating);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (titleId) {
      load(titleId);
      setSelectedGroup(activeGroupId || groups[0]?.id || "");
    } else {
      setData(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [titleId]);

  if (!titleId) return null;

  const title = data?.title;
  const genres = title ? parseJsonArray<string>(title.genres) : [];
  const streamingOn = title ? parseJsonArray<string>(title.streamingOn) : [];
  const cast = title ? parseJsonArray<string>(title.cast) : [];

  const saveProgress = async (nextStatus: string, nextRating?: number | null) => {
    const res = await fetch(`/api/titles/${titleId}/progress`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: nextStatus,
        personalRating: nextRating !== undefined ? nextRating : null,
      }),
    });
    if (res.ok) {
      setStatus(nextStatus);
      toast(`Marked as ${WATCH_STATUS_META[nextStatus]?.label ?? nextStatus}`);
      load(titleId);
      onUpdated?.();
    } else {
      toast("Sign in to track your progress", "error");
    }
  };

  const suggestToGroup = async () => {
    if (!selectedGroup) return toast("Select a group first", "error");
    const res = await fetch(`/api/groups/${selectedGroup}/suggestions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ titleId, pitch }),
    });
    if (res.ok) {
      toast("Suggested to group!");
      setPitch("");
      onUpdated?.();
    } else {
      const err = await res.json().catch(() => ({}));
      toast(err.error || "Could not suggest title", "error");
    }
  };

  const submitComment = async () => {
    if (!commentBody.trim()) return;
    const res = await fetch(`/api/titles/${titleId}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        body: commentBody,
        groupId: activeGroupId || null,
        parentId: replyTo,
      }),
    });
    if (res.ok) {
      setCommentBody("");
      setReplyTo(null);
      toast("Comment posted");
      load(titleId);
    } else {
      toast("Sign in to comment", "error");
    }
  };

  const submitReview = async () => {
    if (reviewBody.trim().length < 4) return toast("Write at least a few words", "error");
    const res = await fetch(`/api/titles/${titleId}/reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rating, body: reviewBody }),
    });
    if (res.ok) {
      setReviewBody("");
      toast("Review published!");
      load(titleId);
      onUpdated?.();
    } else {
      toast("Sign in to post a review", "error");
    }
  };

  const toggleReaction = async (commentId: string, emoji: string) => {
    const res = await fetch(`/api/comments/${commentId}/reactions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ emoji }),
    });
    if (res.ok) load(titleId);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl glass-elevated shadow-2xl border border-[var(--border-strong)]">
        <button
          onClick={onClose}
          className="sticky top-4 float-right mr-4 z-20 p-2 rounded-full bg-black/60 hover:bg-black/80 text-white transition"
        >
          <X className="w-5 h-5" />
        </button>

        {loading || !title ? (
          <div className="p-10 space-y-4 animate-pulse">
            <div className="h-8 w-1/2 bg-[var(--surface-hover)] rounded-lg" />
            <div className="h-40 bg-[var(--surface-hover)] rounded-xl" />
          </div>
        ) : (
          <div className="p-6 sm:p-8 space-y-8">
            {/* Hero */}
            <div className="flex flex-col sm:flex-row gap-6">
              <div className="w-40 sm:w-48 shrink-0 mx-auto sm:mx-0">
                <PosterArtwork
                  title={title.title}
                  contentType={title.contentType}
                  releaseYear={title.releaseYear}
                  rating={title.rating}
                  posterUrl={title.posterUrl}
                  accentFrom={title.accentFrom}
                  accentTo={title.accentTo}
                  isHiddenGem={title.isHiddenGem}
                />
              </div>

              <div className="flex-1 space-y-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    {genres.map((g) => (
                      <span
                        key={g}
                        className="px-2.5 py-0.5 rounded-full text-xs bg-violet-500/15 text-violet-300 border border-violet-500/25"
                      >
                        {g}
                      </span>
                    ))}
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">{title.title}</h2>
                  <div className="flex flex-wrap items-center gap-4 text-sm text-[var(--muted)] mt-2">
                    <span className="flex items-center gap-1 text-amber-400 font-semibold">
                      <Star className="w-4 h-4 fill-amber-400" /> {title.rating.toFixed(1)}/10
                    </span>
                    <span>{title.releaseYear}</span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      {formatRuntime(title.runtimeMinutes, title.episodeCount, title.contentType)}
                    </span>
                    {title.director && <span>Dir. {title.director}</span>}
                  </div>
                </div>

                <p className="text-sm text-[var(--fg)]/85 leading-relaxed">{title.overview}</p>

                {cast.length > 0 && (
                  <p className="text-xs text-[var(--muted)]">
                    <span className="text-[var(--fg)] font-medium">Cast:</span> {cast.join(", ")}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  {streamingOn.map((plat) => (
                    <span
                      key={plat}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-[var(--surface)] border border-[var(--border)]"
                    >
                      <Tv className="w-3 h-3 text-blue-400" /> {plat}
                    </span>
                  ))}
                  {title.trailerUrl && (
                    <a
                      href={title.trailerUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-rose-500/20 text-rose-300 border border-rose-500/30 hover:bg-rose-500/30 transition"
                    >
                      <Play className="w-3 h-3 fill-current" /> Watch Trailer
                    </a>
                  )}
                </div>

                {/* Progress Status Picker */}
                <div className="pt-2 space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                    My Watching Status
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(WATCH_STATUS_META).map(([key, meta]) => (
                      <button
                        key={key}
                        onClick={() => saveProgress(key, key === "WATCHED" ? rating : undefined)}
                        className={cn(
                          "px-3 py-1.5 rounded-lg text-xs font-medium border transition",
                          status === key
                            ? `${meta.bg} ${meta.color}`
                            : "border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)]"
                        )}
                      >
                        {meta.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Suggest to Group */}
            {groups.length > 0 && (
              <div className="p-4 rounded-xl bg-[var(--surface)] border border-[var(--border)] space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Sparkles className="w-4 h-4 text-violet-400" /> Suggest to Group
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <select
                    value={selectedGroup}
                    onChange={(e) => setSelectedGroup(e.target.value)}
                    className="px-3 py-2 rounded-lg text-sm bg-[var(--surface-elevated)] border border-[var(--border)]"
                  >
                    {groups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                  <input
                    value={pitch}
                    onChange={(e) => setPitch(e.target.value)}
                    placeholder="Why should the group watch this? (optional)"
                    className="flex-1 px-3 py-2 rounded-lg text-sm bg-[var(--surface-elevated)] border border-[var(--border)]"
                  />
                  <button
                    onClick={suggestToGroup}
                    className="px-4 py-2 rounded-lg text-sm font-semibold gradient-btn text-white inline-flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" /> Suggest
                  </button>
                </div>
              </div>
            )}

            {/* Quick Review */}
            <div className="space-y-3">
              <h3 className="font-semibold text-base">Reviews ({title.reviews?.length ?? 0})</h3>
              <div className="p-4 rounded-xl bg-[var(--surface)] border border-[var(--border)] space-y-3">
                <div className="flex items-center gap-3">
                  <span className="text-xs text-[var(--muted)]">Your rating:</span>
                  <input
                    type="range"
                    min={1}
                    max={10}
                    step={0.5}
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                    className="accent-violet-500 flex-1 max-w-[180px]"
                  />
                  <span className="text-sm font-bold text-amber-400">{rating}/10</span>
                </div>
                <textarea
                  value={reviewBody}
                  onChange={(e) => setReviewBody(e.target.value)}
                  rows={2}
                  placeholder="Write a quick review or hot take..."
                  className="w-full px-3 py-2 rounded-lg text-sm bg-[var(--surface-elevated)] border border-[var(--border)]"
                />
                <button
                  onClick={submitReview}
                  className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-violet-600 hover:bg-violet-500 text-white transition"
                >
                  Post Review
                </button>
              </div>
              {title.reviews?.map((r: { id: string; rating: number; body: string; user: { name: string; username: string } }) => (
                <div
                  key={r.id}
                  className="p-3.5 rounded-xl bg-[var(--surface)]/70 border border-[var(--border)] space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold">{r.user.name}</span>
                    <span className="text-xs font-bold text-amber-400">★ {r.rating}/10</span>
                  </div>
                  <p className="text-sm text-[var(--fg)]/85">{r.body}</p>
                </div>
              ))}
            </div>

            {/* Comments & Reactions */}
            <div className="space-y-3">
              <h3 className="font-semibold text-base flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-blue-400" /> Discussion ({title.comments?.length ?? 0})
              </h3>
              <div className="flex gap-2">
                <input
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && submitComment()}
                  placeholder={replyTo ? "Write a reply..." : "Join the conversation..."}
                  className="flex-1 px-3 py-2 rounded-lg text-sm bg-[var(--surface)] border border-[var(--border)]"
                />
                {replyTo && (
                  <button
                    onClick={() => setReplyTo(null)}
                    className="px-3 py-2 rounded-lg text-xs text-[var(--muted)] border border-[var(--border)]"
                  >
                    Cancel
                  </button>
                )}
                <button
                  onClick={submitComment}
                  className="px-4 py-2 rounded-lg text-sm font-semibold gradient-btn text-white inline-flex items-center gap-1.5"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3">
                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                {title.comments?.map((c: any) => (
                  <div
                    key={c.id}
                    className="p-3.5 rounded-xl bg-[var(--surface)]/70 border border-[var(--border)] space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold">{c.user.name}</span>
                      <span className="text-[var(--muted)]">{formatRelativeTime(c.createdAt)}</span>
                    </div>
                    <p className="text-sm">{c.body}</p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {REACTION_EMOJIS.map((em) => {
                        const count = (c.reactions ?? []).filter((r: { emoji: string }) => r.emoji === em).length;
                        return (
                          <button
                            key={em}
                            onClick={() => toggleReaction(c.id, em)}
                            className={cn(
                              "px-2 py-0.5 rounded-full text-xs border transition",
                              count > 0
                                ? "bg-violet-500/20 border-violet-500/40"
                                : "border-[var(--border)] hover:bg-[var(--surface-hover)]"
                            )}
                          >
                            {em} {count > 0 ? count : ""}
                          </button>
                        );
                      })}
                      <button
                        onClick={() => setReplyTo(c.id)}
                        className="ml-2 text-xs text-blue-400 hover:underline"
                      >
                        Reply
                      </button>
                    </div>
                    {c.replies?.length > 0 && (
                      <div className="pl-4 border-l border-[var(--border)] space-y-2 mt-2">
                        {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                        {c.replies.map((rep: any) => (
                          <div key={rep.id} className="text-sm">
                            <span className="font-semibold text-xs mr-2">{rep.user.name}</span>
                            <span className="text-[var(--fg)]/85">{rep.body}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
