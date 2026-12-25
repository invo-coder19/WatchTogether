"use client";

import React from "react";
import { Settings, Moon, Sun, Database, Sparkles, Key } from "lucide-react";
import { useTheme } from "@/components/ThemeProvider";

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();

  return (
    <div className="max-w-3xl space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-2.5">
          <Settings className="w-7 h-7 text-violet-400" /> Settings
        </h1>
        <p className="text-sm text-[var(--muted)]">
          Customize your WatchTogether experience and inspect connected services.
        </p>
      </div>

      <div className="p-6 rounded-2xl glass-panel space-y-4">
        <h2 className="font-bold text-base">Appearance</h2>
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => setTheme("dark")}
            className={`p-4 rounded-xl border text-left flex items-center gap-3 transition ${
              theme === "dark"
                ? "border-violet-500/50 bg-violet-500/15"
                : "border-[var(--border)] hover:bg-[var(--surface-hover)]"
            }`}
          >
            <Moon className="w-5 h-5 text-violet-400" />
            <div>
              <p className="font-semibold text-sm">Dark Mode</p>
              <p className="text-xs text-[var(--muted)]">Default streaming aesthetic</p>
            </div>
          </button>
          <button
            onClick={() => setTheme("light")}
            className={`p-4 rounded-xl border text-left flex items-center gap-3 transition ${
              theme === "light"
                ? "border-violet-500/50 bg-violet-500/15"
                : "border-[var(--border)] hover:bg-[var(--surface-hover)]"
            }`}
          >
            <Sun className="w-5 h-5 text-amber-400" />
            <div>
              <p className="font-semibold text-sm">Light Mode</p>
              <p className="text-xs text-[var(--muted)]">Crisp daytime palette</p>
            </div>
          </button>
        </div>
      </div>

      <div className="p-6 rounded-2xl glass-panel space-y-4">
        <h2 className="font-bold text-base">Optional Integrations</h2>
        <div className="space-y-3 text-sm">
          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border)]">
            <Database className="w-4 h-4 text-blue-400 mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold text-xs">Database (Prisma ORM)</p>
              <p className="text-xs text-[var(--muted)]">
                Preconfigured for zero-setup local SQLite (<code>dev.db</code>). Change{" "}
                <code>provider</code> to <code>&quot;postgresql&quot;</code> in{" "}
                <code>prisma/schema.prisma</code> and update <code>DATABASE_URL</code> for
                production PostgreSQL.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border)]">
            <Key className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold text-xs">TMDb Live Search &amp; Posters</p>
              <p className="text-xs text-[var(--muted)]">
                Add <code>TMDB_API_KEY</code> to <code>.env</code> to enrich searches with live
                TMDb posters and metadata. A curated 36-title fallback catalog is always built in.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border)]">
            <Sparkles className="w-4 h-4 text-violet-400 mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold text-xs">AI Recommendation Engine</p>
              <p className="text-xs text-[var(--muted)]">
                Works out of the box with our algorithmic Perfect Match, Taste Clash, and Overlap
                engine. Add <code>OPENAI_API_KEY</code> to enable LLM-generated explanations.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
