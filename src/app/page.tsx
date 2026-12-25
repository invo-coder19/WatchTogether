import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import {
  Film,
  Sparkles,
  Users,
  Vote,
  Shuffle,
  Calendar,
  ArrowRight,
  Gem,
  CheckCircle2,
} from "lucide-react";

export default async function LandingPage() {
  const session = await getSession();
  if (session) redirect("/dashboard");

  return (
    <div className="min-h-screen ambient-bg flex flex-col">
      {/* Header */}
      <header className="max-w-7xl w-full mx-auto px-6 py-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl gradient-btn flex items-center justify-center">
            <Film className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-xl tracking-tight">
            Watch<span className="gradient-text">Together</span>
          </span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="px-4 py-2 rounded-xl text-sm font-medium text-[var(--muted)] hover:text-[var(--fg)] transition"
          >
            Sign in
          </Link>
          <Link
            href="/register"
            className="px-4 py-2 rounded-xl text-sm font-semibold gradient-btn text-white"
          >
            Get started
          </Link>
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 pt-14 pb-20">
        <div className="text-center max-w-4xl mx-auto space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-medium bg-violet-500/15 text-violet-300 border border-violet-500/30">
            <Sparkles className="w-3.5 h-3.5" />
            Stop scrolling endlessly — decide what to watch together
          </div>
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-[1.08]">
            Your Group&apos;s Collaborative{" "}
            <span className="gradient-text">Entertainment Universe</span>
          </h1>
          <p className="text-base sm:text-lg text-[var(--muted)] max-w-2xl mx-auto leading-relaxed">
            WatchTogether blends the taste tracking of Letterboxd, the shared energy of Spotify
            collaborative playlists, and an AI recommendation engine that finds the{" "}
            <span className="text-[var(--fg)] font-medium">Perfect Match</span> for everyone in
            the room.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link
              href="/register"
              className="w-full sm:w-auto px-7 py-3.5 rounded-xl text-sm font-semibold gradient-btn text-white inline-flex items-center justify-center gap-2"
            >
              Launch your group <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/login"
              className="w-full sm:w-auto px-7 py-3.5 rounded-xl text-sm font-semibold glass-elevated hover:bg-[var(--surface-hover)] transition inline-flex items-center justify-center gap-2"
            >
              Try Demo Account
            </Link>
          </div>
        </div>

        {/* Feature cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mt-20">
          {[
            {
              icon: Users,
              title: "Collaborative Groups & Categories",
              desc: "Build private or public watch clubs with invite codes, roles, and unlimited custom collections like 'Movies Under 2 Hours'.",
              accent: "text-violet-400 bg-violet-500/15",
            },
            {
              icon: Vote,
              title: "Live Suggestions & Voting",
              desc: "Pitch movies, TV shows, anime, or documentaries. Upvote, downvote, and trigger Group Watch Decision when it's showtime.",
              accent: "text-blue-400 bg-blue-500/15",
            },
            {
              icon: Sparkles,
              title: "AI Perfect Match & Taste Clash",
              desc: "Score titles by collective genre overlap, ratings, and unwatched status — and bridge disagreements automatically.",
              accent: "text-pink-400 bg-pink-500/15",
            },
            {
              icon: Shuffle,
              title: "Blind Pick & Watch Roulette",
              desc: "Indecisive night? Filter by runtime or genre and let Watch Roulette spin a weighted pick everyone will enjoy.",
              accent: "text-amber-400 bg-amber-500/15",
            },
            {
              icon: Calendar,
              title: "Watch Party Planner",
              desc: "Propose a movie night, vote on dates, coordinate RSVPs, and track who has actually watched each episode.",
              accent: "text-emerald-400 bg-emerald-500/15",
            },
            {
              icon: Gem,
              title: "Hidden Gems & Overlap Analyzer",
              desc: "Visualize taste similarity across your crew with interactive charts and uncover acclaimed under-the-radar picks.",
              accent: "text-cyan-400 bg-cyan-500/15",
            },
          ].map((f) => (
            <div
              key={f.title}
              className="p-6 rounded-2xl glass-panel hover:border-[var(--border-strong)] transition space-y-3"
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${f.accent}`}>
                <f.icon className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-base">{f.title}</h3>
              <p className="text-sm text-[var(--muted)] leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-16 p-6 rounded-2xl glass-panel flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm text-[var(--muted)]">
          {[
            "Movies, TV, Anime & Documentaries",
            "Individual Progress Tracking",
            "Real-time SSE Collaboration",
            "Dark & Light Modes",
          ].map((item) => (
            <span key={item} className="inline-flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              {item}
            </span>
          ))}
        </div>
      </main>
    </div>
  );
}
