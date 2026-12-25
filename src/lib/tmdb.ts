import { prisma } from "./prisma";
import { CURATED_CATALOG } from "./catalog-fallback";

const TMDB_GENRE_MAP: Record<number, string> = {
  28: "Action",
  12: "Adventure",
  16: "Animation",
  35: "Comedy",
  80: "Crime",
  99: "Documentary",
  18: "Drama",
  10751: "Family",
  14: "Fantasy",
  36: "History",
  27: "Horror",
  10402: "Music",
  9648: "Mystery",
  10749: "Romance",
  878: "Sci-Fi",
  53: "Thriller",
};

interface TmdbSearchResult {
  id: number;
  media_type?: "movie" | "tv";
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
  vote_count?: number;
  popularity?: number;
  genre_ids?: number[];
  original_language?: string;
}

const ACCENT_PALETTES = [
  ["#4c1d95", "#1e3a8a"],
  ["#0f766e", "#1e293b"],
  ["#9d174d", "#312e81"],
  ["#b45309", "#1c1917"],
  ["#1d4ed8", "#6d28d9"],
  ["#14532d", "#0f172a"],
];

export async function searchCatalog(query: string, typeFilter?: string) {
  const q = query.trim();

  // 1. Always search local database first
  const localMatches = await prisma.entertainmentTitle.findMany({
    where: {
      AND: [
        typeFilter && typeFilter !== "ALL" ? { contentType: typeFilter } : {},
        q
          ? {
              OR: [
                { title: { contains: q } },
                { overview: { contains: q } },
                { genres: { contains: q } },
                { tags: { contains: q } },
                { director: { contains: q } },
              ],
            }
          : {},
      ],
    },
    orderBy: [{ rating: "desc" }, { popularity: "desc" }],
    take: 40,
  });

  // 2. If TMDB_API_KEY is configured and user typed a search query, enrich from TMDb
  const tmdbKey = process.env.TMDB_API_KEY;
  if (tmdbKey && q.length >= 2) {
    try {
      const res = await fetch(
        `https://api.themoviedb.org/3/search/multi?api_key=${encodeURIComponent(tmdbKey)}&query=${encodeURIComponent(q)}&include_adult=false`,
        { next: { revalidate: 3600 } }
      );
      if (res.ok) {
        const data = (await res.json()) as { results?: TmdbSearchResult[] };
        const items = (data.results ?? [])
          .filter((r) => r.media_type === "movie" || r.media_type === "tv")
          .slice(0, 8);

        for (const item of items) {
          const isTv = item.media_type === "tv";
          const externalId = `tmdb:${item.media_type}:${item.id}`;
          const existing = await prisma.entertainmentTitle.findUnique({ where: { externalId } });
          if (existing) continue;

          const genres = (item.genre_ids ?? []).map((id) => TMDB_GENRE_MAP[id]).filter(Boolean);
          const isAnime = isTv && genres.includes("Animation") && item.original_language === "ja";
          const isDoc = genres.includes("Documentary");
          const contentType = isAnime ? "ANIME" : isDoc ? "DOCUMENTARY" : isTv ? "TV" : "MOVIE";
          const dateStr = item.release_date || item.first_air_date || "2024";
          const palette = ACCENT_PALETTES[item.id % ACCENT_PALETTES.length];

          const created = await prisma.entertainmentTitle.create({
            data: {
              externalId,
              title: item.title || item.name || "Untitled",
              originalTitle: item.original_title || item.original_name || null,
              contentType,
              releaseYear: parseInt(dateStr.slice(0, 4), 10) || 2024,
              genres: JSON.stringify(genres.length ? genres : ["Drama"]),
              overview: item.overview || "No overview available.",
              posterUrl: item.poster_path ? `https://image.tmdb.org/t/p/w500${item.poster_path}` : null,
              backdropUrl: item.backdrop_path
                ? `https://image.tmdb.org/t/p/w1280${item.backdrop_path}`
                : null,
              accentFrom: palette[0],
              accentTo: palette[1],
              rating: Number((item.vote_average ?? 7.0).toFixed(1)),
              voteCount: item.vote_count ?? 0,
              popularity: item.popularity ?? 50,
              streamingOn: JSON.stringify([]),
              cast: JSON.stringify([]),
              language: item.original_language === "ja" ? "Japanese" : "English",
              tags: JSON.stringify([]),
              isHiddenGem: (item.vote_average ?? 0) >= 7.5 && (item.popularity ?? 100) < 40,
            },
          });
          localMatches.push(created);
        }
      }
    } catch {
      // Graceful fallback to local catalog
    }
  }

  return localMatches;
}

export function getFallbackCatalogSummary() {
  return {
    total: CURATED_CATALOG.length,
    tmdbConfigured: Boolean(process.env.TMDB_API_KEY),
    llmConfigured: Boolean(process.env.OPENAI_API_KEY),
    googleOAuthConfigured: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
  };
}
