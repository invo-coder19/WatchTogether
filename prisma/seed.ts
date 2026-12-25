import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { CURATED_CATALOG } from "../src/lib/catalog-fallback";

const prisma = new PrismaClient();

async function main() {
  console.log("🎬 Seeding WatchTogether database...");

  // 1. Seed Entertainment Catalog
  const titleMap = new Map<string, string>();
  for (const item of CURATED_CATALOG) {
    const saved = await prisma.entertainmentTitle.upsert({
      where: { externalId: item.externalId },
      update: {
        title: item.title,
        overview: item.overview,
        rating: item.rating,
        popularity: item.popularity,
        accentFrom: item.accentFrom,
        accentTo: item.accentTo,
        isHiddenGem: Boolean(item.isHiddenGem),
      },
      create: {
        externalId: item.externalId,
        title: item.title,
        originalTitle: item.originalTitle ?? null,
        contentType: item.contentType,
        releaseYear: item.releaseYear,
        genres: JSON.stringify(item.genres),
        overview: item.overview,
        accentFrom: item.accentFrom,
        accentTo: item.accentTo,
        rating: item.rating,
        voteCount: item.voteCount,
        popularity: item.popularity,
        runtimeMinutes: item.runtimeMinutes ?? null,
        episodeCount: item.episodeCount ?? null,
        seasonCount: item.seasonCount ?? null,
        trailerUrl: item.trailerUrl ?? null,
        streamingOn: JSON.stringify(item.streamingOn),
        director: item.director ?? null,
        cast: JSON.stringify(item.cast),
        language: item.language,
        tags: JSON.stringify(item.tags),
        isHiddenGem: Boolean(item.isHiddenGem),
      },
    });
    titleMap.set(item.externalId, saved.id);
  }
  console.log(`✅ Seeded ${titleMap.size} entertainment titles`);

  // 2. Seed Demo Users (password for all demo accounts: "password123")
  const passwordHash = await bcrypt.hash("password123", 10);

  const usersData = [
    {
      email: "maya@watchtogether.app",
      username: "maya_cinema",
      name: "Maya Patel",
      bio: "Sci-fi theorist, Criterion lurker, and chronic note-taker during credits.",
      avatarUrl: "https://avatars.githubusercontent.com/u/1024025?v=4",
      genres: ["Sci-Fi", "Thriller", "Mystery", "Psychological", "Drama"],
      disliked: ["Horror"],
      days: ["Fri", "Sat"],
    },
    {
      email: "leo@watchtogether.app",
      username: "leo_frames",
      name: "Leo Brooks",
      bio: "Always down for a clever comedy, whodunit, or anything under 2 hours.",
      avatarUrl: "https://avatars.githubusercontent.com/u/1?v=4",
      genres: ["Comedy", "Mystery", "Crime", "Sci-Fi", "Action"],
      disliked: [],
      days: ["Fri", "Sat", "Sun"],
    },
    {
      email: "hana@watchtogether.app",
      username: "hana_sakura",
      name: "Hana Takahashi",
      bio: "Anime evangelist, Studio Ghibli soul, and lover of gorgeous cinematography.",
      avatarUrl: "https://avatars.githubusercontent.com/u/2?v=4",
      genres: ["Animation", "Fantasy", "Drama", "Sci-Fi", "Romance"],
      disliked: [],
      days: ["Sat", "Sun"],
    },
    {
      email: "devon@watchtogether.app",
      username: "devon_nights",
      name: "Devon Reyes",
      bio: "Elevated horror defender and documentary binge-watcher.",
      avatarUrl: "https://avatars.githubusercontent.com/u/3?v=4",
      genres: ["Horror", "Thriller", "Documentary", "Mystery", "Crime"],
      disliked: ["Romance"],
      days: ["Thu", "Fri", "Sat"],
    },
  ];

  const users = [];
  for (const u of usersData) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: { name: u.name, bio: u.bio },
      create: {
        email: u.email,
        username: u.username,
        name: u.name,
        bio: u.bio,
        passwordHash,
        avatarUrl: null,
        theme: "dark",
      },
    });

    await prisma.userPreference.upsert({
      where: { userId: user.id },
      update: {
        favoriteGenres: JSON.stringify(u.genres),
        dislikedGenres: JSON.stringify(u.disliked),
        availabilityDays: JSON.stringify(u.days),
      },
      create: {
        userId: user.id,
        favoriteGenres: JSON.stringify(u.genres),
        dislikedGenres: JSON.stringify(u.disliked),
        availabilityDays: JSON.stringify(u.days),
        preferredTypes: JSON.stringify(["MOVIE", "TV", "ANIME", "DOCUMENTARY"]),
        maxRuntimeMinutes: 170,
        favoriteTitleIds: JSON.stringify(
          [
            titleMap.get("wt:movie:interstellar"),
            titleMap.get("wt:movie:parasite"),
          ].filter(Boolean)
        ),
      },
    });
    users.push(user);
  }
  const [maya, leo, hana, devon] = users;
  console.log(`✅ Seeded ${users.length} users (password: password123)`);

  // 3. Seed Groups
  const midnightCrew = await prisma.group.upsert({
    where: { slug: "midnight-cinema-crew" },
    update: {},
    create: {
      name: "Midnight Cinema Crew",
      slug: "midnight-cinema-crew",
      description: "Friday night watch parties, mind-bending thrillers, cozy anime marathons, and heated post-credit debates.",
      accentColor: "#8B5CF6",
      visibility: "PUBLIC",
      creatorId: maya.id,
    },
  });

  const weekendDocs = await prisma.group.upsert({
    where: { slug: "weekend-watch-club" },
    update: {},
    create: {
      name: "Weekend Watch Club",
      slug: "weekend-watch-club",
      description: "Short series, acclaimed documentaries, and movies under 2 hours for effortless Sunday nights.",
      accentColor: "#3B82F6",
      visibility: "PRIVATE",
      creatorId: leo.id,
    },
  });

  // Memberships
  const memberships = [
    { groupId: midnightCrew.id, userId: maya.id, role: "ADMIN" },
    { groupId: midnightCrew.id, userId: leo.id, role: "MODERATOR" },
    { groupId: midnightCrew.id, userId: hana.id, role: "MEMBER" },
    { groupId: midnightCrew.id, userId: devon.id, role: "MEMBER" },
    { groupId: weekendDocs.id, userId: leo.id, role: "ADMIN" },
    { groupId: weekendDocs.id, userId: maya.id, role: "MEMBER" },
    { groupId: weekendDocs.id, userId: devon.id, role: "MEMBER" },
  ];
  for (const m of memberships) {
    await prisma.groupMember.upsert({
      where: { groupId_userId: { groupId: m.groupId, userId: m.userId } },
      update: { role: m.role },
      create: m,
    });
  }

  // Invitations
  const nextMonth = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  await prisma.invitation.upsert({
    where: { code: "MIDNIGHT" },
    update: { expiresAt: nextMonth, revoked: false },
    create: {
      groupId: midnightCrew.id,
      code: "MIDNIGHT",
      createdBy: maya.id,
      role: "MEMBER",
      maxUses: 25,
      expiresAt: nextMonth,
    },
  });
  await prisma.invitation.upsert({
    where: { code: "WKND2026" },
    update: { expiresAt: nextMonth, revoked: false },
    create: {
      groupId: weekendDocs.id,
      code: "WKND2026",
      createdBy: leo.id,
      role: "MEMBER",
      maxUses: 10,
      expiresAt: nextMonth,
    },
  });

  // 4. Custom Categories
  const categoriesSpec = [
    {
      groupId: midnightCrew.id,
      name: "Weekend Watchlist",
      description: "Approved picks queued up for our next group hangout.",
      emoji: "🍿",
      color: "#8B5CF6",
      createdBy: maya.id,
      isDefault: true,
      titles: ["wt:movie:interstellar", "wt:movie:parasite", "wt:movie:everything-everywhere", "wt:movie:knives-out"],
    },
    {
      groupId: midnightCrew.id,
      name: "Psychological Thrillers",
      description: "Twist endings and late-night theory crafting.",
      emoji: "🧠",
      color: "#3B82F6",
      createdBy: maya.id,
      titles: ["wt:tv:severance", "wt:tv:dark", "wt:movie:coherence", "wt:movie:shutter-island"],
    },
    {
      groupId: midnightCrew.id,
      name: "Anime Recommendations",
      description: "Curated by Hana for anime newcomers and veterans alike.",
      emoji: "✨",
      color: "#EC4899",
      createdBy: hana.id,
      titles: ["wt:anime:frieren", "wt:anime:steins-gate", "wt:anime:your-name", "wt:anime:odd-taxi"],
    },
    {
      groupId: midnightCrew.id,
      name: "Underrated Gems",
      description: "High-rated films most of our friends somehow missed.",
      emoji: "💎",
      color: "#10B981",
      createdBy: devon.id,
      titles: ["wt:movie:past-lives", "wt:movie:the-fall", "wt:movie:aftersun", "wt:movie:memories-of-murder"],
    },
    {
      groupId: midnightCrew.id,
      name: "Movies Under 2 Hours",
      description: "Tight, unforgettable films for weeknights.",
      emoji: "⏱️",
      color: "#F59E0B",
      createdBy: leo.id,
      titles: ["wt:movie:palm-springs", "wt:movie:grand-budapest", "wt:movie:whiplash", "wt:movie:game-night"],
    },
    {
      groupId: weekendDocs.id,
      name: "Short Series",
      description: "Complete stories you can finish in a weekend.",
      emoji: "📺",
      color: "#3B82F6",
      createdBy: leo.id,
      isDefault: true,
      titles: ["wt:tv:chernobyl", "wt:tv:station-eleven", "wt:anime:odd-taxi"],
    },
    {
      groupId: weekendDocs.id,
      name: "Eye-Opening Docs",
      description: "Real stories that linger long after the credits.",
      emoji: "🎥",
      color: "#14B8A6",
      createdBy: devon.id,
      titles: ["wt:doc:free-solo", "wt:doc:three-identical-strangers", "wt:doc:jiro-dreams-of-sushi"],
    },
  ];

  const categoryMap = new Map<string, string>();
  for (const c of categoriesSpec) {
    const cat = await prisma.category.upsert({
      where: { groupId_name: { groupId: c.groupId, name: c.name } },
      update: { description: c.description, emoji: c.emoji, color: c.color },
      create: {
        groupId: c.groupId,
        name: c.name,
        description: c.description,
        emoji: c.emoji,
        color: c.color,
        createdBy: c.createdBy,
        isDefault: Boolean(c.isDefault),
      },
    });
    categoryMap.set(c.name, cat.id);

    for (let i = 0; i < c.titles.length; i++) {
      const tid = titleMap.get(c.titles[i]);
      if (!tid) continue;
      await prisma.categoryTitle.upsert({
        where: { categoryId_titleId: { categoryId: cat.id, titleId: tid } },
        update: {},
        create: {
          categoryId: cat.id,
          titleId: tid,
          addedBy: c.createdBy,
          sortOrder: i,
        },
      });
    }
  }

  // 5. Suggestions & Votes
  const suggestionsSpec = [
    {
      groupId: midnightCrew.id,
      extId: "wt:tv:severance",
      by: maya.id,
      pitch: "The mystery box is unreal—let's watch episodes 1 & 2 together on Friday!",
      status: "OPEN",
      votes: [
        { u: maya.id, v: 1 },
        { u: leo.id, v: 1 },
        { u: hana.id, v: 1 },
        { u: devon.id, v: 1 },
      ],
    },
    {
      groupId: midnightCrew.id,
      extId: "wt:movie:coherence",
      by: devon.id,
      pitch: "89 minutes of pure dinner-party paranoia. Zero budget, maximum mind-blow.",
      status: "OPEN",
      votes: [
        { u: devon.id, v: 1 },
        { u: maya.id, v: 1 },
        { u: leo.id, v: 1 },
      ],
    },
    {
      groupId: midnightCrew.id,
      extId: "wt:anime:frieren",
      by: hana.id,
      pitch: "Even if you don't usually watch anime, this will wreck you in the best way.",
      status: "OPEN",
      votes: [
        { u: hana.id, v: 1 },
        { u: maya.id, v: 1 },
        { u: leo.id, v: -1 },
      ],
    },
    {
      groupId: midnightCrew.id,
      extId: "wt:movie:palm-springs",
      by: leo.id,
      pitch: "Need a hilarious pallet cleanser after all the heavy thrillers lately.",
      status: "OPEN",
      votes: [
        { u: leo.id, v: 1 },
        { u: hana.id, v: 1 },
        { u: maya.id, v: 1 },
      ],
    },
    {
      groupId: midnightCrew.id,
      extId: "wt:movie:hereditary",
      by: devon.id,
      pitch: "Horror night contender! Turn the lights off for this one.",
      status: "OPEN",
      votes: [
        { u: devon.id, v: 1 },
        { u: maya.id, v: -1 },
      ],
    },
    {
      groupId: midnightCrew.id,
      extId: "wt:movie:dune-2",
      by: maya.id,
      pitch: "Absolute theatrical spectacle—crank up the sound system.",
      status: "APPROVED",
      votes: [
        { u: maya.id, v: 1 },
        { u: leo.id, v: 1 },
        { u: hana.id, v: 1 },
        { u: devon.id, v: 1 },
      ],
    },
  ];

  for (const s of suggestionsSpec) {
    const tid = titleMap.get(s.extId);
    if (!tid) continue;
    const suggestion = await prisma.suggestion.upsert({
      where: { groupId_titleId: { groupId: s.groupId, titleId: tid } },
      update: { pitch: s.pitch, status: s.status },
      create: {
        groupId: s.groupId,
        titleId: tid,
        suggestedBy: s.by,
        pitch: s.pitch,
        status: s.status,
      },
    });
    for (const vote of s.votes) {
      await prisma.vote.upsert({
        where: { suggestionId_userId: { suggestionId: suggestion.id, userId: vote.u } },
        update: { value: vote.v },
        create: { suggestionId: suggestion.id, userId: vote.u, value: vote.v },
      });
    }
  }

  // 6. Individual Watch Progress
  const progressSpec = [
    { u: maya.id, ext: "wt:movie:interstellar", status: "WATCHED", rating: 9.5, ep: 0 },
    { u: leo.id, ext: "wt:movie:interstellar", status: "WATCHED", rating: 8.5, ep: 0 },
    { u: hana.id, ext: "wt:movie:interstellar", status: "WATCHED", rating: 9.0, ep: 0 },
    { u: devon.id, ext: "wt:movie:interstellar", status: "WANT_TO_WATCH", rating: null, ep: 0 },

    { u: maya.id, ext: "wt:movie:parasite", status: "WATCHED", rating: 9.5, ep: 0 },
    { u: leo.id, ext: "wt:movie:parasite", status: "WATCHED", rating: 9.0, ep: 0 },
    { u: devon.id, ext: "wt:movie:parasite", status: "WATCHED", rating: 8.5, ep: 0 },
    { u: hana.id, ext: "wt:movie:parasite", status: "WATCHING", rating: null, ep: 0 },

    { u: maya.id, ext: "wt:tv:severance", status: "WATCHING", rating: 9.2, ep: 6 },
    { u: leo.id, ext: "wt:tv:severance", status: "WANT_TO_WATCH", rating: null, ep: 0 },
    { u: hana.id, ext: "wt:tv:severance", status: "ON_HOLD", rating: null, ep: 2 },
    { u: devon.id, ext: "wt:tv:severance", status: "WATCHING", rating: 9.0, ep: 5 },

    { u: hana.id, ext: "wt:anime:frieren", status: "WATCHED", rating: 9.8, ep: 28 },
    { u: maya.id, ext: "wt:anime:frieren", status: "WATCHING", rating: 9.0, ep: 10 },
    { u: leo.id, ext: "wt:movie:knives-out", status: "WATCHED", rating: 8.8, ep: 0 },
    { u: devon.id, ext: "wt:movie:get-out", status: "WATCHED", rating: 9.2, ep: 0 },
    { u: leo.id, ext: "wt:tv:the-bear", status: "WATCHING", rating: 8.7, ep: 14 },
  ];

  for (const p of progressSpec) {
    const tid = titleMap.get(p.ext);
    if (!tid) continue;
    await prisma.watchProgress.upsert({
      where: { userId_titleId: { userId: p.u, titleId: tid } },
      update: { status: p.status, personalRating: p.rating, episodesWatched: p.ep },
      create: {
        userId: p.u,
        titleId: tid,
        status: p.status,
        personalRating: p.rating,
        episodesWatched: p.ep,
        completedAt: p.status === "WATCHED" ? new Date() : null,
      },
    });
  }

  // 7. Reviews & Comments
  const sevId = titleMap.get("wt:tv:severance");
  const cohId = titleMap.get("wt:movie:coherence");
  const parId = titleMap.get("wt:movie:parasite");

  if (parId) {
    await prisma.review.upsert({
      where: { userId_titleId: { userId: maya.id, titleId: parId } },
      update: {},
      create: {
        userId: maya.id,
        titleId: parId,
        rating: 9.5,
        body: "One of the sharpest tonal shifts in modern cinema. Starts as a razor-sharp comedy and quietly becomes an unforgettable thriller.",
      },
    });
  }

  const existingComments = await prisma.comment.count();
  if (existingComments === 0 && sevId && cohId) {
    const c1 = await prisma.comment.create({
      data: {
        userId: maya.id,
        titleId: sevId,
        groupId: midnightCrew.id,
        body: "That Episode 4 cliffhanger broke my brain. Everyone needs to catch up before Friday's watch party!",
      },
    });
    await prisma.comment.create({
      data: {
        userId: devon.id,
        titleId: sevId,
        groupId: midnightCrew.id,
        parentId: c1.id,
        body: "Hard agree. The cinematography alone feels like watching a Kubrick thriller.",
      },
    });
    await prisma.reaction.create({
      data: { userId: leo.id, commentId: c1.id, emoji: "🔥" },
    });
    await prisma.comment.create({
      data: {
        userId: leo.id,
        titleId: cohId,
        groupId: midnightCrew.id,
        body: "I'm bringing glow sticks if we watch this one.",
      },
    });
  }

  // 8. Watch Party
  const existingParties = await prisma.watchParty.count();
  if (existingParties === 0 && cohId && sevId) {
    const friday = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
    friday.setHours(20, 30, 0, 0);
    const saturday = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
    saturday.setHours(21, 0, 0, 0);

    const party = await prisma.watchParty.create({
      data: {
        groupId: midnightCrew.id,
        titleId: cohId,
        hostId: maya.id,
        name: "Mind-Bend Friday: Coherence Night",
        description: "Popcorn ready, phones away, theories in the chat right after credits roll!",
        proposedDate: friday,
        dateOptions: JSON.stringify([
          {
            id: "opt-fri",
            label: "Fri 8:30 PM",
            isoDate: friday.toISOString(),
            voterIds: [maya.id, leo.id, devon.id],
          },
          {
            id: "opt-sat",
            label: "Sat 9:00 PM",
            isoDate: saturday.toISOString(),
            voterIds: [hana.id, maya.id],
          },
        ]),
        locationType: "ONLINE",
        locationNote: "Discord Screening Room #1",
        status: "PROPOSED",
      },
    });

    await prisma.watchPartyRsvp.createMany({
      data: [
        { partyId: party.id, userId: maya.id, status: "GOING" },
        { partyId: party.id, userId: leo.id, status: "GOING" },
        { partyId: party.id, userId: hana.id, status: "MAYBE" },
        { partyId: party.id, userId: devon.id, status: "GOING" },
      ],
    });
  }

  // 9. Activity Feed & Notifications
  const existingLogs = await prisma.activityLog.count();
  if (existingLogs === 0) {
    await prisma.activityLog.createMany({
      data: [
        {
          groupId: midnightCrew.id,
          userId: maya.id,
          action: "SUGGESTED",
          summary: "suggested Severance to Midnight Cinema Crew",
        },
        {
          groupId: midnightCrew.id,
          userId: devon.id,
          action: "SUGGESTED",
          summary: "suggested Coherence for Friday's thriller night",
        },
        {
          groupId: midnightCrew.id,
          userId: hana.id,
          action: "WATCHED",
          summary: "finished Frieren: Beyond Journey's End and rated it 9.8/10",
        },
        {
          groupId: midnightCrew.id,
          userId: leo.id,
          action: "CATEGORY_CREATED",
          summary: "created category Movies Under 2 Hours",
        },
        {
          groupId: midnightCrew.id,
          userId: maya.id,
          action: "PARTY_CREATED",
          summary: "proposed Watch Party: Mind-Bend Friday: Coherence Night",
        },
      ],
    });

    await prisma.notification.createMany({
      data: [
        {
          userId: maya.id,
          type: "VOTE_RECEIVED",
          title: "Your suggestion is trending!",
          message: "Severance reached +4 votes in Midnight Cinema Crew.",
          link: `/groups/${midnightCrew.id}`,
        },
        {
          userId: maya.id,
          type: "SUGGESTION_ADDED",
          title: "New group suggestion",
          message: "Devon suggested Coherence to Midnight Cinema Crew.",
          link: `/groups/${midnightCrew.id}`,
        },
        {
          userId: maya.id,
          type: "PARTY_INVITE",
          title: "Watch Party RSVP update",
          message: "Leo and Devon marked Going for Coherence Night.",
          link: `/groups/${midnightCrew.id}`,
        },
      ],
    });
  }

  console.log("🚀 WatchTogether seed complete!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
