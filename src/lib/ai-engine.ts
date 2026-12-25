import { prisma } from "./prisma";
import { parseJsonArray } from "./utils";

export interface MemberTasteProfile {
  userId: string;
  name: string;
  username: string;
  avatarUrl: string | null;
  favoriteGenres: string[];
  dislikedGenres: string[];
  watchedTitleIds: Set<string>;
  ratingsByGenre: Record<string, number[]>;
  avgRating: number;
  availabilityDays: string[];
}

export interface PerfectMatchResult {
  titleId: string;
  score: number; // 0-100
  breakdown: {
    genreOverlap: number;
    ratingFit: number;
    unwatchedBonus: number;
    votingSignal: number;
    diversityScore: number;
  };
  explanation: string;
  matchedGenres: string[];
  unwatchedByCount: number;
  totalMembers: number;
  isHiddenGem: boolean;
  isBridgePick: boolean;
  title: {
    id: string;
    title: string;
    contentType: string;
    releaseYear: number;
    genres: string[];
    overview: string;
    posterUrl: string | null;
    accentFrom: string;
    accentTo: string;
    rating: number;
    popularity: number;
    runtimeMinutes: number | null;
    episodeCount: number | null;
    streamingOn: string[];
    tags: string[];
    isHiddenGem: boolean;
  };
}

export interface InterestOverlapData {
  compatibilityScore: number;
  commonGenres: Array<{ genre: string; count: number; percentage: number; members: string[] }>;
  divergentGenres: Array<{ genre: string; fans: string[]; nonFans: string[] }>;
  bridgeGenres: Array<{ genre: string; reason: string }>;
  memberSimilarities: Array<{
    aName: string;
    bName: string;
    similarity: number;
    sharedGenres: string[];
  }>;
  sharedFavoriteTitles: Array<{ id: string; title: string; count: number; accentFrom: string; accentTo: string }>;
  genreChartData: Array<{ genre: string; groupScore: number; [memberKey: string]: string | number }>;
  memberNames: string[];
}

export async function buildGroupTasteProfiles(groupId: string): Promise<MemberTasteProfile[]> {
  const members = await prisma.groupMember.findMany({
    where: { groupId },
    include: {
      user: {
        include: {
          preferences: true,
          watchProgress: {
            include: { title: true },
          },
        },
      },
    },
  });

  return members.map(({ user }) => {
    const favoriteGenres = parseJsonArray<string>(user.preferences?.favoriteGenres);
    const dislikedGenres = parseJsonArray<string>(user.preferences?.dislikedGenres);
    const availabilityDays = parseJsonArray<string>(user.preferences?.availabilityDays);

    const watchedTitleIds = new Set<string>();
    const ratingsByGenre: Record<string, number[]> = {};
    const allRatings: number[] = [];

    for (const wp of user.watchProgress) {
      if (wp.status === "WATCHED") {
        watchedTitleIds.add(wp.titleId);
      }
      if (wp.personalRating != null) {
        allRatings.push(wp.personalRating);
        const genres = parseJsonArray<string>(wp.title.genres);
        for (const g of genres) {
          ratingsByGenre[g] = ratingsByGenre[g] ?? [];
          ratingsByGenre[g].push(wp.personalRating);
        }
      }
    }

    const avgRating =
      allRatings.length > 0
        ? allRatings.reduce((a, b) => a + b, 0) / allRatings.length
        : 7.5;

    return {
      userId: user.id,
      name: user.name,
      username: user.username,
      avatarUrl: user.avatarUrl,
      favoriteGenres,
      dislikedGenres,
      watchedTitleIds,
      ratingsByGenre,
      avgRating,
      availabilityDays,
    };
  });
}

function jaccardSimilarity(a: string[], b: string[]): number {
  const setA = new Set(a);
  const setB = new Set(b);
  if (setA.size === 0 && setB.size === 0) return 0;
  let intersection = 0;
  for (const item of setA) {
    if (setB.has(item)) intersection++;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export async function analyzeGroupOverlap(groupId: string): Promise<InterestOverlapData> {
  const profiles = await buildGroupTasteProfiles(groupId);
  const total = Math.max(profiles.length, 1);

  const genreCounts = new Map<string, string[]>();
  for (const p of profiles) {
    for (const g of p.favoriteGenres) {
      const list = genreCounts.get(g) ?? [];
      list.push(p.name.split(" ")[0]);
      genreCounts.set(g, list);
    }
  }

  const allGenresSorted = [...genreCounts.entries()].sort((a, b) => b[1].length - a[1].length);

  const commonGenres = allGenresSorted
    .filter(([, members]) => members.length >= Math.min(2, total))
    .map(([genre, members]) => ({
      genre,
      count: members.length,
      percentage: Math.round((members.length / total) * 100),
      members,
    }));

  const divergentGenres = allGenresSorted
    .filter(([, members]) => members.length === 1 && total >= 2)
    .map(([genre, fans]) => ({
      genre,
      fans,
      nonFans: profiles
        .map((p) => p.name.split(" ")[0])
        .filter((n) => !fans.includes(n)),
    }))
    .slice(0, 6);

  // Pairwise member similarity
  const memberSimilarities: InterestOverlapData["memberSimilarities"] = [];
  let simSum = 0;
  let pairCount = 0;
  for (let i = 0; i < profiles.length; i++) {
    for (let j = i + 1; j < profiles.length; j++) {
      const a = profiles[i];
      const b = profiles[j];
      const sim = Math.round(jaccardSimilarity(a.favoriteGenres, b.favoriteGenres) * 100);
      const shared = a.favoriteGenres.filter((g) => b.favoriteGenres.includes(g));
      memberSimilarities.push({
        aName: a.name.split(" ")[0],
        bName: b.name.split(" ")[0],
        similarity: sim,
        sharedGenres: shared,
      });
      simSum += sim;
      pairCount++;
    }
  }

  const compatibilityScore =
    pairCount > 0 ? Math.min(98, Math.max(42, Math.round(simSum / pairCount + 18))) : 85;

  // Shared favorite / highly-rated watched titles
  const watchedHits = await prisma.watchProgress.findMany({
    where: {
      userId: { in: profiles.map((p) => p.userId) },
      OR: [{ status: "WATCHED" }, { personalRating: { gte: 8 } }],
    },
    include: { title: true },
  });

  const titleCountMap = new Map<
    string,
    { id: string; title: string; count: number; accentFrom: string; accentTo: string }
  >();
  for (const w of watchedHits) {
    const existing = titleCountMap.get(w.titleId);
    if (existing) {
      existing.count += 1;
    } else {
      titleCountMap.set(w.titleId, {
        id: w.title.id,
        title: w.title.title,
        count: 1,
        accentFrom: w.title.accentFrom,
        accentTo: w.title.accentTo,
      });
    }
  }

  const sharedFavoriteTitles = [...titleCountMap.values()]
    .filter((t) => t.count >= Math.min(2, total))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  // Bridge genres that connect divergent tastes
  const bridgeGenres: InterestOverlapData["bridgeGenres"] = [];
  if (commonGenres.length > 0 && divergentGenres.length > 0) {
    const topCommon = commonGenres[0].genre;
    for (const d of divergentGenres.slice(0, 3)) {
      bridgeGenres.push({
        genre: `${topCommon} + ${d.genre}`,
        reason: `Combines the group's love for ${topCommon} with ${d.fans.join(", ")}'s pick of ${d.genre}.`,
      });
    }
  } else {
    bridgeGenres.push({
      genre: "Mystery + Comedy",
      reason: "A crowd-pleasing blend that bridges thriller fans and lighthearted viewers.",
    });
  }

  // Recharts radar/bar data for top 7 genres
  const memberNames = profiles.map((p) => p.name.split(" ")[0]);
  const topGenresForChart = allGenresSorted.slice(0, 7).map(([g]) => g);
  const genreChartData = topGenresForChart.map((genre) => {
    const row: { genre: string; groupScore: number; [key: string]: string | number } = {
      genre,
      groupScore: Math.round(((genreCounts.get(genre)?.length ?? 0) / total) * 100),
    };
    for (const p of profiles) {
      const first = p.name.split(" ")[0];
      const likes = p.favoriteGenres.includes(genre) ? 85 : 25;
      const ratings = p.ratingsByGenre[genre];
      const ratedScore =
        ratings && ratings.length > 0
          ? Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10)
          : likes;
      row[first] = Math.round(likes * 0.6 + ratedScore * 0.4);
    }
    return row;
  });

  return {
    compatibilityScore,
    commonGenres,
    divergentGenres,
    bridgeGenres,
    memberSimilarities: memberSimilarities.sort((a, b) => b.similarity - a.similarity),
    sharedFavoriteTitles,
    genreChartData,
    memberNames,
  };
}

export async function getGroupRecommendations(
  groupId: string,
  mode: "PERFECT_MATCH" | "TASTE_CLASH" | "HIDDEN_GEM" | "GROUP_DECISION" = "PERFECT_MATCH",
  limit = 10
): Promise<PerfectMatchResult[]> {
  const profiles = await buildGroupTasteProfiles(groupId);
  const totalMembers = Math.max(profiles.length, 1);

  const [titles, suggestions] = await Promise.all([
    prisma.entertainmentTitle.findMany(),
    prisma.suggestion.findMany({
      where: { groupId },
      include: { votes: true },
    }),
  ]);

  const suggestionByTitle = new Map<string, { score: number; count: number }>();
  for (const s of suggestions) {
    const voteScore = s.votes.reduce((sum, v) => sum + v.value, 0);
    suggestionByTitle.set(s.titleId, { score: voteScore, count: s.votes.length });
  }

  // Genre weights across group
  const genreFreq = new Map<string, number>();
  const dislikedFreq = new Map<string, number>();
  for (const p of profiles) {
    for (const g of p.favoriteGenres) {
      genreFreq.set(g, (genreFreq.get(g) ?? 0) + 1);
    }
    for (const g of p.dislikedGenres) {
      dislikedFreq.set(g, (dislikedFreq.get(g) ?? 0) + 1);
    }
  }

  const results: PerfectMatchResult[] = [];

  for (const t of titles) {
    const genres = parseJsonArray<string>(t.genres);
    const streamingOn = parseJsonArray<string>(t.streamingOn);
    const tags = parseJsonArray<string>(t.tags);

    // 1. Genre overlap (0-35)
    let genreHits = 0;
    const matchedGenres: string[] = [];
    for (const g of genres) {
      const freq = genreFreq.get(g) ?? 0;
      if (freq > 0) {
        genreHits += freq / totalMembers;
        matchedGenres.push(g);
      }
      const dislikePenalty = dislikedFreq.get(g) ?? 0;
      if (dislikePenalty > 0) genreHits -= (dislikePenalty / totalMembers) * 0.4;
    }
    const genreOverlap = Math.max(0, Math.min(35, Math.round((genreHits / Math.max(genres.length, 1)) * 42)));

    // 2. Quality/Rating fit (0-25)
    const ratingFit = Math.max(0, Math.min(25, Math.round((t.rating / 10) * 25)));

    // 3. Unwatched bonus (0-20)
    const unwatchedByCount = profiles.filter((p) => !p.watchedTitleIds.has(t.id)).length;
    const unwatchedBonus = Math.round((unwatchedByCount / totalMembers) * 20);

    // 4. Group voting signal (0-12)
    const sugg = suggestionByTitle.get(t.id);
    const votingSignal = sugg ? Math.max(0, Math.min(12, 5 + sugg.score * 2)) : 0;

    // 5. Diversity / bridge bonus (0-8)
    const fanCoverage = profiles.filter((p) =>
      p.favoriteGenres.some((fg) => genres.includes(fg))
    ).length;
    const isBridgePick = genres.length >= 2 && fanCoverage >= Math.min(2, totalMembers);
    const diversityScore = Math.round((fanCoverage / totalMembers) * 8);

    let score = genreOverlap + ratingFit + unwatchedBonus + votingSignal + diversityScore;

    // Mode-specific filtering & scoring adjustments
    if (mode === "HIDDEN_GEM") {
      const gemBoost = t.isHiddenGem || t.popularity < 55 ? 12 : -28;
      score += gemBoost;
    } else if (mode === "TASTE_CLASH") {
      // Favor multi-genre titles that satisfy members with divergent single-member genres
      const bridgesDivergent = genres.some((g) => (genreFreq.get(g) ?? 0) === 1);
      const hitsMajority = genres.some((g) => (genreFreq.get(g) ?? 0) >= Math.ceil(totalMembers / 2));
      if (bridgesDivergent && hitsMajority) score += 16;
      else if (genres.length >= 3) score += 6;
      else score -= 18;
    } else if (mode === "GROUP_DECISION") {
      // Strongly prefer suggested titles that most haven't watched yet
      if (sugg) score += 14;
      if (unwatchedByCount === 0 && totalMembers > 1) score -= 30;
    }

    score = Math.max(35, Math.min(99, Math.round(score)));

    const explanationParts: string[] = [];
    if (mode === "TASTE_CLASH") {
      explanationParts.push(
        matchedGenres.length >= 2
          ? `Bridges competing tastes by blending ${matchedGenres.slice(0, 2).join(" & ")}.`
          : `Cross-genre blend (${genres.slice(0, 2).join(" + ")}) designed to win over skeptics.`
      );
    } else if (mode === "HIDDEN_GEM") {
      explanationParts.push(
        `Acclaimed (${t.rating}/10) yet under-the-radar pick matching ${matchedGenres.slice(0, 2).join(" & ") || "your group vibe"}.`
      );
    } else if (mode === "GROUP_DECISION" && sugg) {
      explanationParts.push(
        `Group suggestion with ${sugg.score >= 0 ? "+" : ""}${sugg.score} net votes and unwatched by ${unwatchedByCount}/${totalMembers} members.`
      );
    } else if (matchedGenres.length > 0) {
      explanationParts.push(
        `Strong ${matchedGenres.slice(0, 2).join(" & ")} overlap across ${fanCoverage}/${totalMembers} members`
      );
    } else {
      explanationParts.push(`Critically acclaimed (${t.rating}/10) wildcard pick`);
    }

    if (mode !== "GROUP_DECISION" && unwatchedByCount > 0 && totalMembers > 1) {
      explanationParts.push(`unwatched by ${unwatchedByCount} of ${totalMembers} members.`);
    } else if (sugg && mode === "PERFECT_MATCH") {
      explanationParts.push(`already trending in group votes (+${sugg.score}).`);
    }

    results.push({
      titleId: t.id,
      score,
      breakdown: {
        genreOverlap,
        ratingFit,
        unwatchedBonus,
        votingSignal,
        diversityScore,
      },
      explanation: explanationParts.join(" — ").replace(" — .", "."),
      matchedGenres,
      unwatchedByCount,
      totalMembers,
      isHiddenGem: t.isHiddenGem || t.popularity < 50,
      isBridgePick,
      title: {
        id: t.id,
        title: t.title,
        contentType: t.contentType,
        releaseYear: t.releaseYear,
        genres,
        overview: t.overview,
        posterUrl: t.posterUrl,
        accentFrom: t.accentFrom,
        accentTo: t.accentTo,
        rating: t.rating,
        popularity: t.popularity,
        runtimeMinutes: t.runtimeMinutes,
        episodeCount: t.episodeCount,
        streamingOn,
        tags,
        isHiddenGem: t.isHiddenGem,
      },
    });
  }

  return results.sort((a, b) => b.score - a.score).slice(0, limit);
}

// Optional LLM enhancement if OPENAI_API_KEY is configured
export async function generateLlmExplanation(
  groupName: string,
  titleName: string,
  genres: string[],
  memberGenresSummary: string
): Promise<string | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;
  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        max_tokens: 90,
        messages: [
          {
            role: "system",
            content: "You are a witty, concise movie curator for WatchTogether. Write 1-2 sentences explaining why a group will love watching a title together.",
          },
          {
            role: "user",
            content: `Group: "${groupName}". Member tastes: ${memberGenresSummary}. Title: "${titleName}" (${genres.join(", ")}). Why is this a great group pick?`,
          },
        ],
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.choices?.[0]?.message?.content?.trim() ?? null;
  } catch {
    return null;
  }
}
