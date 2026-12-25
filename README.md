# WatchTogether — Collaborative Entertainment Universe

A full-stack collaborative entertainment discovery, watchlist, voting, and AI recommendation platform built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Prisma ORM**, and **Recharts**.

WatchTogether blends the taste tracking of Letterboxd, the shared energy of Spotify collaborative playlists, and an AI recommendation engine designed to help **groups decide what to watch together**.

---

## Features Implemented

- **Authentication & User Profiles**
  - Email/password registration and login (`bcryptjs` + signed HTTP-only JWT cookie via `jose`).
  - Unique usernames, favorite genres editor, watch statistics (total watched, watch time hours, reviews, groups).
  - Pre-seeded demo accounts (password: `password123`).
- **Groups, Invitations & Role-Based Permissions**
  - Private & public groups with unique expiring invitation codes (`MIDNIGHT`, `WKND2026`).
  - Roles: `ADMIN`, `MODERATOR`, `MEMBER`.
  - Group-level protection on private groups and invite usage limits.
- **Discovery, Shared Watchlists & Custom Categories**
  - Curated 36-title fallback catalog (movies, TV shows, anime, documentaries) + live **TMDb API** enrichment when `TMDB_API_KEY` is configured.
  - Unlimited custom categories per group (create, follow, add/remove/move titles).
  - Group completion percentage bars showing who has watched each title.
- **Suggestions, Voting & Real-Time Collaboration**
  - Upvote/downvote suggestions (one changeable vote per user per title).
  - Sort by popularity or newest, notifications on suggestions & votes.
  - Live **Server-Sent Events (SSE)** stream (`/api/groups/[id]/events`) pushes group updates across tabs.
- **Individual Watching Progress & Social Layer**
  - Per-member status: `WANT_TO_WATCH`, `WATCHING`, `WATCHED`, `ON_HOLD`, `DROPPED`.
  - Reviews with spoilers flag, threaded comments with replies, and emoji reactions (`🔥`, `❤️`, `😂`, `🤯`, `👍`).
  - Activity feed & notification center.
- **AI Recommendations & Unique Features**
  - **Perfect Match**: 0–100 score combining genre overlap, ratings, unwatched bonus, voting signals, and diversity.
  - **Group Watch Decision**: Ranks unwatched group suggestions to break deadlocks.
  - **Taste Clash**: Recommends cross-genre bridge picks for groups with differing tastes.
  - **Hidden Gems**: Surfaces critically acclaimed, lower-popularity titles.
  - **Interest Overlap Analyzer**: Interactive Recharts Radar & Bar charts plus member taste-similarity pairs.
  - **Blind Pick & Watch Roulette**: Animated random/weighted picker with genre and runtime filters.
  - **Watch Party Planner**: Propose nights, vote on dates, and track RSVPs (`Going` / `Maybe` / `Decline`).
- **UI/UX**
  - Streaming-platform aesthetic with dark mode default + light mode toggle.
  - Responsive sidebar + mobile drawer, cinema gradient poster fallback artwork, skeleton loaders, and toast notifications.

---

## Database Schema (17+ Normalized Models)

Defined in [`prisma/schema.prisma`](prisma/schema.prisma):

`User`, `UserPreference`, `Group`, `GroupMember`, `Invitation`, `EntertainmentTitle`, `Category`, `CategoryTitle`, `CategoryFollow`, `Suggestion`, `Vote`, `WatchProgress`, `Review`, `Comment`, `Reaction`, `Notification`, `WatchParty`, `WatchPartyRsvp`, `RecommendationHistory`, `ActivityLog`.

> **Note on Database Provider**: Local development defaults to SQLite (`file:./dev.db`) so you can run the app immediately with zero external database setup. To deploy on PostgreSQL, change `provider = "sqlite"` to `provider = "postgresql"` in `prisma/schema.prisma` and set `DATABASE_URL` in `.env` (see `.env.example`).

---

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Push schema to database & generate Prisma client
npx prisma db push

# 3. Seed catalog, demo users, groups, votes, watch parties, and activity
npm run db:seed

# 4. Run development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Demo Accounts (password: `password123`)
| Name | Email | Taste Profile |
| --- | --- | --- |
| Maya Patel | `maya@watchtogether.app` | Sci-Fi, Thriller, Mystery, Psychological |
| Leo Brooks | `leo@watchtogether.app` | Comedy, Mystery, Crime, Sci-Fi |
| Hana Takahashi | `hana@watchtogether.app` | Animation, Fantasy, Drama, Romance |
| Devon Reyes | `devon@watchtogether.app` | Horror, Thriller, Documentary, Crime |

Sample invite codes: `MIDNIGHT` (Midnight Cinema Crew), `WKND2026` (Weekend Watch Club).

---

## Optional Environment Variables

See `.env.example`:
- `TMDB_API_KEY`: Enables live TMDb movie/TV search & posters.
- `OPENAI_API_KEY`: Enables LLM-generated natural-language recommendation explanations.
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`: Google OAuth credentials.
