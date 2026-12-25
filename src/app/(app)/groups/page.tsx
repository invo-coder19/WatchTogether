"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Users, Plus, Lock, Globe, KeyRound, ArrowRight, X } from "lucide-react";
import { useToast } from "@/components/ToastProvider";

export default function GroupsPage() {
  const router = useRouter();
  const { toast } = useToast();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [groups, setGroups] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [discover, setDiscover] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [inviteCode, setInviteCode] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<"PRIVATE" | "PUBLIC">("PRIVATE");
  const [accentColor, setAccentColor] = useState("#8B5CF6");

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/groups");
      if (res.ok) {
        const json = await res.json();
        setGroups(json.groups ?? []);
        setDiscover(json.discoverGroups ?? []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const createGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/groups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, description, visibility, accentColor }),
    });
    const data = await res.json();
    if (!res.ok) return toast(data.error || "Failed to create group", "error");
    toast(`Created "${data.group.name}"!`);
    setShowCreate(false);
    setName("");
    setDescription("");
    router.push(`/groups/${data.group.id}`);
  };

  const joinByCode = async () => {
    if (!inviteCode.trim()) return;
    const res = await fetch("/api/groups/join", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: inviteCode.trim() }),
    });
    const data = await res.json();
    if (!res.ok) return toast(data.error || "Invalid invite code", "error");
    toast(`Joined ${data.groupName || "group"}!`);
    setInviteCode("");
    router.push(`/groups/${data.groupId}`);
  };

  const joinPublic = async (groupId: string) => {
    const res = await fetch("/api/groups/join", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ groupId }),
    });
    if (res.ok) {
      toast("Joined group!");
      router.push(`/groups/${groupId}`);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-2.5">
            <Users className="w-7 h-7 text-violet-400" /> My Groups
          </h1>
          <p className="text-sm text-[var(--muted)]">
            Shared spaces where your friends, family, or community organize and vote on what to watch.
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="px-5 py-2.5 rounded-xl text-sm font-semibold gradient-btn text-white inline-flex items-center justify-center gap-2"
        >
          <Plus className="w-4 h-4" /> Create Group
        </button>
      </div>

      {/* Join with Invite Code */}
      <div className="p-4 rounded-2xl glass-panel flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="flex items-center gap-2 text-sm font-medium text-[var(--muted)] shrink-0">
          <KeyRound className="w-4 h-4 text-blue-400" /> Have an invite code?
        </div>
        <input
          value={inviteCode}
          onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
          placeholder="e.g. MIDNIGHT"
          className="flex-1 px-3.5 py-2 rounded-xl text-sm bg-[var(--surface-elevated)] border border-[var(--border)] uppercase tracking-widest"
        />
        <button
          onClick={joinByCode}
          className="px-5 py-2 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-500 text-white transition"
        >
          Join Group
        </button>
      </div>

      {/* My groups list */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-pulse">
          <div className="h-44 rounded-2xl bg-[var(--surface)]" />
          <div className="h-44 rounded-2xl bg-[var(--surface)]" />
        </div>
      ) : groups.length === 0 ? (
        <div className="p-12 rounded-2xl glass-panel text-center space-y-2">
          <p className="font-semibold">You haven&apos;t joined any groups yet</p>
          <p className="text-sm text-[var(--muted)]">
            Create your first group or enter invite code <span className="font-mono text-violet-300">MIDNIGHT</span>.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {groups.map((g) => (
            <Link
              key={g.id}
              href={`/groups/${g.id}`}
              className="group p-6 rounded-2xl glass-panel hover:border-[var(--border-strong)] transition space-y-4 relative overflow-hidden"
            >
              <div
                className="absolute top-0 left-0 right-0 h-1"
                style={{ background: g.accentColor || "#8B5CF6" }}
              />
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold group-hover:text-violet-300 transition">
                      {g.name}
                    </h2>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--surface-elevated)] border border-[var(--border)]">
                      {g.visibility === "PRIVATE" ? (
                        <><Lock className="w-2.5 h-2.5" /> Private</>
                      ) : (
                        <><Globe className="w-2.5 h-2.5" /> Public</>
                      )}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--muted)] line-clamp-2">
                    {g.description || "Collaborative entertainment space"}
                  </p>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-violet-500/15 text-violet-300 border border-violet-500/25">
                  {g.myRole}
                </span>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[var(--border)] text-xs text-[var(--muted)]">
                <div className="flex items-center gap-4">
                  <span>{g._count.members} members</span>
                  <span>{g._count.categories} categories</span>
                  <span>{g._count.suggestions} suggestions</span>
                </div>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Public groups to discover */}
      {discover.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-bold">Public Communities</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {discover.map((g) => (
              <div
                key={g.id}
                className="p-5 rounded-2xl glass-panel flex items-center justify-between gap-4"
              >
                <div>
                  <h3 className="font-semibold text-sm">{g.name}</h3>
                  <p className="text-xs text-[var(--muted)]">
                    {g._count.members} members · {g._count.categories} categories
                  </p>
                </div>
                <button
                  onClick={() => joinPublic(g.id)}
                  className="px-4 py-1.5 rounded-lg text-xs font-semibold gradient-btn text-white"
                >
                  Join
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Create Group Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <form
            onSubmit={createGroup}
            className="w-full max-w-md p-6 rounded-2xl glass-elevated space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Create a New Group</h2>
              <button type="button" onClick={() => setShowCreate(false)}>
                <X className="w-5 h-5 text-[var(--muted)]" />
              </button>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-[var(--muted)]">Group Name</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Friday Night Cinephiles"
                className="w-full px-3.5 py-2 rounded-xl text-sm bg-[var(--surface)] border border-[var(--border)]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-[var(--muted)]">Description</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What kinds of movies, shows, or anime do you watch together?"
                className="w-full px-3.5 py-2 rounded-xl text-sm bg-[var(--surface)] border border-[var(--border)]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs text-[var(--muted)]">Visibility</label>
                <select
                  value={visibility}
                  onChange={(e) => setVisibility(e.target.value as "PRIVATE" | "PUBLIC")}
                  className="w-full px-3 py-2 rounded-xl text-sm bg-[var(--surface)] border border-[var(--border)]"
                >
                  <option value="PRIVATE">Private (Invite only)</option>
                  <option value="PUBLIC">Public</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-[var(--muted)]">Accent Color</label>
                <input
                  type="color"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  className="w-full h-9 rounded-xl bg-[var(--surface)] border border-[var(--border)] cursor-pointer"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl text-sm font-semibold gradient-btn text-white"
            >
              Create Group
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
