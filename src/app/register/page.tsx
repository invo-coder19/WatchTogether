"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Film, ArrowRight } from "lucide-react";
import { useToast } from "@/components/ToastProvider";

export default function RegisterPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, username, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Could not create account", "error");
        return;
      }
      toast("Welcome to WatchTogether!");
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
          <p className="text-sm text-[var(--muted)]">Create your profile and start building watchlists</p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 sm:p-7 rounded-2xl glass-elevated space-y-4 shadow-2xl">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--muted)]">Full Name</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Alex Rivera"
              className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[var(--surface)] border border-[var(--border)] focus:outline-none focus:border-violet-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--muted)]">Unique Username</label>
            <input
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="alex_watches"
              className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[var(--surface)] border border-[var(--border)] focus:outline-none focus:border-violet-500"
            />
          </div>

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
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[var(--surface)] border border-[var(--border)] focus:outline-none focus:border-violet-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl text-sm font-semibold gradient-btn text-white inline-flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {loading ? "Creating account..." : "Create Account"} <ArrowRight className="w-4 h-4" />
          </button>

          <p className="text-center text-xs text-[var(--muted)] pt-1">
            Already have an account?{" "}
            <Link href="/login" className="text-violet-400 hover:underline font-medium">
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
