import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function parseJsonArray<T = string>(value: string | null | undefined, fallback: T[] = []): T[] {
  if (!value) return fallback;
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

export function formatRuntime(minutes?: number | null, episodeCount?: number | null, contentType?: string): string {
  if (contentType === "TV" || contentType === "ANIME") {
    if (episodeCount) return `${episodeCount} eps`;
    if (minutes) return `${minutes}m/ep`;
    return "Series";
  }
  if (!minutes) return "TBA";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function formatRelativeTime(dateInput: Date | string): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return "just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function generateInviteCode(length = 8): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < length; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export const WATCH_STATUS_META: Record<
  string,
  { label: string; color: string; bg: string }
> = {
  WANT_TO_WATCH: { label: "Want to Watch", color: "text-blue-400", bg: "bg-blue-500/15 border-blue-500/30" },
  WATCHING: { label: "Watching", color: "text-purple-400", bg: "bg-purple-500/15 border-purple-500/30" },
  WATCHED: { label: "Watched", color: "text-emerald-400", bg: "bg-emerald-500/15 border-emerald-500/30" },
  ON_HOLD: { label: "On Hold", color: "text-amber-400", bg: "bg-amber-500/15 border-amber-500/30" },
  DROPPED: { label: "Dropped", color: "text-rose-400", bg: "bg-rose-500/15 border-rose-500/30" },
};

export const CONTENT_TYPE_LABELS: Record<string, string> = {
  MOVIE: "Movie",
  TV: "TV Show",
  ANIME: "Anime",
  DOCUMENTARY: "Documentary",
};

export const ALL_GENRES = [
  "Sci-Fi",
  "Thriller",
  "Drama",
  "Comedy",
  "Mystery",
  "Action",
  "Adventure",
  "Fantasy",
  "Horror",
  "Romance",
  "Crime",
  "Animation",
  "Documentary",
  "Psychological",
  "History",
  "Music",
  "Family",
  "Slice of Life",
];

// Simple in-memory rate limiter for API protection
const rateMap = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(key: string, limit = 60, windowMs = 60_000): boolean {
  const now = Date.now();
  const entry = rateMap.get(key);
  if (!entry || entry.resetAt < now) {
    rateMap.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= limit) return false;
  entry.count += 1;
  return true;
}
