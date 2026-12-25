"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck, Activity } from "lucide-react";
import { formatRelativeTime } from "@/lib/utils";
import { useToast } from "@/components/ToastProvider";

export default function ActivityPage() {
  const { toast } = useToast();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [notifications, setNotifications] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [activity, setActivity] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const res = await fetch("/api/notifications");
    if (res.ok) {
      const json = await res.json();
      setNotifications(json.notifications ?? []);
      setActivity(json.activity ?? []);
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const markAllRead = async () => {
    const res = await fetch("/api/notifications", { method: "PATCH" });
    if (res.ok) {
      toast("All notifications marked read");
      load();
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-2.5">
            <Bell className="w-7 h-7 text-violet-400" /> Activity &amp; Notifications
          </h1>
          <p className="text-sm text-[var(--muted)]">
            Stay synced on suggestions, votes, replies, and watch party invites.
          </p>
        </div>
        <button
          onClick={markAllRead}
          className="px-4 py-2 rounded-xl text-xs font-semibold glass-elevated hover:bg-[var(--surface-hover)] inline-flex items-center gap-1.5"
        >
          <CheckCheck className="w-4 h-4 text-emerald-400" /> Mark all read
        </button>
      </div>

      {loading ? (
        <div className="h-48 rounded-2xl bg-[var(--surface)] animate-pulse" />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="space-y-3">
            <h2 className="font-bold text-base">Notifications</h2>
            {notifications.length === 0 ? (
              <div className="p-8 rounded-2xl glass-panel text-center text-sm text-[var(--muted)]">
                You&apos;re all caught up!
              </div>
            ) : (
              notifications.map((n) => (
                <Link
                  key={n.id}
                  href={n.link || "/dashboard"}
                  className={`block p-4 rounded-2xl glass-panel transition ${
                    !n.read ? "border-violet-500/40 bg-violet-500/10" : ""
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-sm">{n.title}</p>
                    <span className="text-[11px] text-[var(--muted)]">
                      {formatRelativeTime(n.createdAt)}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--muted)] mt-1">{n.message}</p>
                </Link>
              ))
            )}
          </section>

          <section className="space-y-3">
            <h2 className="font-bold text-base flex items-center gap-2">
              <Activity className="w-4 h-4 text-blue-400" /> Group Activity Feed
            </h2>
            <div className="p-4 rounded-2xl glass-panel space-y-3">
              {activity.length === 0 ? (
                <p className="text-sm text-[var(--muted)] text-center py-6">No recent activity.</p>
              ) : (
                activity.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-start justify-between gap-3 py-2 border-b border-[var(--border)] last:border-0 text-xs"
                  >
                    <div>
                      <span className="font-semibold">{log.user.name}</span>{" "}
                      <span className="text-[var(--muted)]">{log.summary}</span>
                      {log.group && (
                        <span className="ml-1.5 text-violet-400">· {log.group.name}</span>
                      )}
                    </div>
                    <span className="text-[var(--muted)] shrink-0">
                      {formatRelativeTime(log.createdAt)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
