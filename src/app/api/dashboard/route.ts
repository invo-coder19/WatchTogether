import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getGroupRecommendations } from "@/lib/ai-engine";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const memberships = await prisma.groupMember.findMany({
    where: { userId: user.id },
    include: { group: true },
  });
  const groupIds = memberships.map((m) => m.groupId);

  const [
    continueWatching,
    recentlyAdded,
    trendingSuggestions,
    popularCategories,
    upcomingParties,
    recentActivity,
    unreadNotifications,
  ] = await Promise.all([
    prisma.watchProgress.findMany({
      where: { userId: user.id, status: "WATCHING" },
      include: { title: true },
      orderBy: { updatedAt: "desc" },
      take: 6,
    }),
    prisma.entertainmentTitle.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
    groupIds.length > 0
      ? prisma.suggestion.findMany({
          where: { groupId: { in: groupIds } },
          include: {
            title: true,
            group: { select: { id: true, name: true, accentColor: true } },
            author: { select: { id: true, name: true, username: true } },
            votes: true,
          },
          take: 12,
        })
      : [],
    groupIds.length > 0
      ? prisma.category.findMany({
          where: { groupId: { in: groupIds } },
          include: {
            group: { select: { id: true, name: true } },
            _count: { select: { titles: true, follows: true } },
            titles: { take: 3, include: { title: true } },
          },
          orderBy: { updatedAt: "desc" },
          take: 6,
        })
      : [],
    groupIds.length > 0
      ? prisma.watchParty.findMany({
          where: {
            groupId: { in: groupIds },
            status: { in: ["PROPOSED", "CONFIRMED"] },
          },
          include: {
            title: true,
            group: { select: { id: true, name: true, accentColor: true } },
            rsvps: true,
          },
          orderBy: { proposedDate: "asc" },
          take: 4,
        })
      : [],
    prisma.activityLog.findMany({
      where: {
        OR: [{ userId: user.id }, { groupId: { in: groupIds } }],
      },
      include: {
        user: { select: { id: true, name: true, username: true } },
        group: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
    prisma.notification.count({ where: { userId: user.id, read: false } }),
  ]);

  const sortedTrending = trendingSuggestions
    .map((s) => ({
      ...s,
      score: s.votes.reduce((sum, v) => sum + v.value, 0),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);

  const aiRecommendations =
    groupIds.length > 0
      ? await getGroupRecommendations(groupIds[0], "PERFECT_MATCH", 6)
      : [];

  return NextResponse.json({
    user,
    primaryGroup: memberships[0]?.group ?? null,
    groupsCount: groupIds.length,
    unreadNotifications,
    continueWatching,
    recentlyAdded,
    trendingSuggestions: sortedTrending,
    popularCategories,
    upcomingParties,
    recentActivity,
    aiRecommendations,
  });
}
