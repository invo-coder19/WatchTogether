import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseJsonArray } from "@/lib/utils";
import { z } from "zod";

const updateProfileSchema = z.object({
  name: z.string().min(2).max(50).optional(),
  bio: z.string().max(300).optional(),
  theme: z.enum(["dark", "light"]).optional(),
  avatarUrl: z.string().url().or(z.literal("")).nullable().optional(),
  favoriteGenres: z.array(z.string()).optional(),
  dislikedGenres: z.array(z.string()).optional(),
  preferredTypes: z.array(z.string()).optional(),
  availabilityDays: z.array(z.string()).optional(),
  maxRuntimeMinutes: z.number().int().min(30).max(300).optional(),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [progress, reviews, groupCount] = await Promise.all([
    prisma.watchProgress.findMany({
      where: { userId: user.id },
      include: { title: true },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.review.findMany({
      where: { userId: user.id },
      include: { title: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.groupMember.count({ where: { userId: user.id } }),
  ]);

  const watched = progress.filter((p) => p.status === "WATCHED");
  const watching = progress.filter((p) => p.status === "WATCHING");
  const wantToWatch = progress.filter((p) => p.status === "WANT_TO_WATCH");

  let totalMinutes = 0;
  const genreTally: Record<string, number> = {};
  for (const w of watched) {
    if (w.title.contentType === "MOVIE" || w.title.contentType === "DOCUMENTARY") {
      totalMinutes += w.title.runtimeMinutes ?? 110;
    } else {
      const eps = w.episodesWatched || w.title.episodeCount || 10;
      totalMinutes += eps * (w.title.runtimeMinutes ?? 35);
    }
    for (const g of parseJsonArray<string>(w.title.genres)) {
      genreTally[g] = (genreTally[g] ?? 0) + 1;
    }
  }

  const topGenres = Object.entries(genreTally)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, count]) => ({ name, count }));

  return NextResponse.json({
    user,
    stats: {
      totalWatched: watched.length,
      currentlyWatching: watching.length,
      wantToWatch: wantToWatch.length,
      totalReviews: reviews.length,
      groupCount,
      watchTimeHours: Math.round((totalMinutes / 60) * 10) / 10,
      topGenres,
    },
    progress,
    reviews,
  });
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });
    }

    const d = parsed.data;
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        ...(d.name !== undefined ? { name: d.name } : {}),
        ...(d.bio !== undefined ? { bio: d.bio } : {}),
        ...(d.theme !== undefined ? { theme: d.theme } : {}),
        ...(d.avatarUrl !== undefined ? { avatarUrl: d.avatarUrl || null } : {}),
      },
      select: {
        id: true,
        email: true,
        username: true,
        name: true,
        avatarUrl: true,
        bio: true,
        theme: true,
      },
    });

    if (
      d.favoriteGenres ||
      d.dislikedGenres ||
      d.preferredTypes ||
      d.availabilityDays ||
      d.maxRuntimeMinutes !== undefined
    ) {
      await prisma.userPreference.upsert({
        where: { userId: user.id },
        create: {
          userId: user.id,
          favoriteGenres: JSON.stringify(d.favoriteGenres ?? []),
          dislikedGenres: JSON.stringify(d.dislikedGenres ?? []),
          preferredTypes: JSON.stringify(d.preferredTypes ?? ["MOVIE", "TV", "ANIME", "DOCUMENTARY"]),
          availabilityDays: JSON.stringify(d.availabilityDays ?? ["Fri", "Sat", "Sun"]),
          maxRuntimeMinutes: d.maxRuntimeMinutes ?? 180,
        },
        update: {
          ...(d.favoriteGenres ? { favoriteGenres: JSON.stringify(d.favoriteGenres) } : {}),
          ...(d.dislikedGenres ? { dislikedGenres: JSON.stringify(d.dislikedGenres) } : {}),
          ...(d.preferredTypes ? { preferredTypes: JSON.stringify(d.preferredTypes) } : {}),
          ...(d.availabilityDays ? { availabilityDays: JSON.stringify(d.availabilityDays) } : {}),
          ...(d.maxRuntimeMinutes !== undefined ? { maxRuntimeMinutes: d.maxRuntimeMinutes } : {}),
        },
      });
    }

    return NextResponse.json({ user: updatedUser });
  } catch (err) {
    console.error("Update profile error:", err);
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
  }
}
