import { NextRequest, NextResponse } from "next/server";
import { searchCatalog } from "@/lib/tmdb";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q") ?? "";
  const type = req.nextUrl.searchParams.get("type") ?? "ALL";
  const genre = req.nextUrl.searchParams.get("genre") ?? "";
  const maxRuntime = Number(req.nextUrl.searchParams.get("maxRuntime") ?? 0);
  const hiddenGemOnly = req.nextUrl.searchParams.get("hiddenGem") === "true";

  let titles = await searchCatalog(q, type);

  if (genre && genre !== "ALL") {
    titles = titles.filter((t) => t.genres.toLowerCase().includes(genre.toLowerCase()));
  }
  if (maxRuntime > 0) {
    titles = titles.filter((t) => !t.runtimeMinutes || t.runtimeMinutes <= maxRuntime);
  }
  if (hiddenGemOnly) {
    titles = titles.filter((t) => t.isHiddenGem || t.popularity < 50);
  }

  const user = await getCurrentUser();
  let myProgressMap: Record<string, { status: string; personalRating: number | null; episodesWatched: number }> = {};
  if (user) {
    const progress = await prisma.watchProgress.findMany({ where: { userId: user.id } });
    for (const p of progress) {
      myProgressMap[p.titleId] = {
        status: p.status,
        personalRating: p.personalRating,
        episodesWatched: p.episodesWatched,
      };
    }
  }

  return NextResponse.json({
    titles,
    myProgressMap,
  });
}
