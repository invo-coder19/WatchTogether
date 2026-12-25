"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Film, ArrowRight, Sparkles } from "lucide-react";
import { useToast } from "@/components/ToastProvider";

const DEMO_ACCOUNTS = [
  { email: "maya@watchtogether.app", name: "Maya Patel", role: "Sci-Fi & Thrillers" },
  { email: "leo@watchtogether.app", name: "Leo Brooks", role: "Comedy & Whodunits" },
  { email: "hana@watchtogether.app", name: "Hana Takahashi", role: "Anime & Fantasy" },
  { email: "devon@watchtogether.app", name: "Devon Reyes", role: "Horror & Docs" },
];

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const submitLogin = async (loginEmail: string, loginPassword: string) => {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Sign in failed", "error");
        return;
      }
      toast(`Welcome back, ${data.user.name}!`);
      router.push("/dashboard");
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen ambient-bg flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl gradient-btn flex items-center justify-center">
              <Film className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-2xl">
              Watch<span className="gradient-text">Together</span>
            </span>
          </Link>
          <p className="text-sm text-[var(--muted)]">Sign in to your collaborative watchlist universe</p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitLogin(email, password);
          }}
          className="p-6 sm:p-7 rounded-2xl glass-elevated space-y-4 shadow-2xl"
        >
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--muted)]">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[var(--surface)] border border-[var(--border)] focus:outline-none focus:border-violet-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--muted)]">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[var(--surface)] border border-[var(--border)] focus:outline-none focus:border-violet-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl text-sm font-semibold gradient-btn text-white inline-flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign in"} <ArrowRight className="w-4 h-4" />
          </button>

          <p className="text-center text-xs text-[var(--muted)] pt-1">
            New to WatchTogether?{" "}
            <Link href="/register" className="text-violet-400 hover:underline font-medium">
              Create an account
            </Link>
          </p>
        </form>

        {/* Quick Demo Accounts */}
        <div className="p-4 rounded-2xl glass-panel space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-violet-300">
            <Sparkles className="w-3.5 h-3.5" /> Quick Demo Accounts (password: password123)
          </div>
          <div className="grid grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                disabled={loading}
                onClick={() => submitLogin(acc.email, "password123")}
                className="text-left p-2.5 rounded-xl bg-[var(--surface-elevated)] hover:bg-[var(--surface-hover)] border border-[var(--border)] transition"
              >
                <p className="text-xs font-semibold truncate">{acc.name}</p>
                <p className="text-[10px] text-[var(--muted)] truncate">{acc.role}</p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
