# Contributing to WatchTogether

Thank you for your interest in contributing to **WatchTogether** — a collaborative entertainment discovery, watchlist, voting, and AI recommendation platform.

## Getting Started

1. **Fork & Clone**
   ```bash
   git clone https://github.com/invo-coder19/WatchTogether.git
   cd WatchTogether
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup**
   Copy `.env.example` to `.env` and fill in any optional keys (`TMDB_API_KEY`, `OPENAI_API_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`). Local development works out of the box with SQLite (`file:./dev.db`).

4. **Database Setup**
   ```bash
   npx prisma db push
   npm run db:seed
   ```

5. **Run Development Server**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

## Project Structure

- `prisma/` — Prisma schema (`schema.prisma`) and seed script (`seed.ts`)
- `src/app/` — Next.js App Router pages and API route handlers
- `src/components/` — Reusable UI components (`AppShell`, `PosterArtwork`, `TitleDetailModal`, `InterestOverlapChart`, etc.)
- `src/lib/` — Auth, Prisma client, TMDb + curated catalog fallback, AI recommendation engine, SSE event bus, and Zod validators

## How to Contribute

1. **Create a branch** from `main`:
   ```bash
   git checkout -b feat/your-feature-name
   ```
   Use prefixes like `feat/`, `fix/`, `docs/`, `refactor/`, or `chore/`.

2. **Make your changes** following the existing conventions:
   - Use **TypeScript** with strict typing.
   - Validate API request payloads with **Zod** (`src/lib/validators.ts`).
   - Protect private group endpoints with `getCurrentUser()` and `requireGroupMembership()`.
   - Keep external API integrations (TMDb, OpenAI, Google OAuth) graceful with fallbacks when keys are missing.
   - Match the existing dark-mode-first streaming UI tokens in `src/app/globals.css`.

3. **Test your changes** locally:
   ```bash
   npm run lint
   npm run build
   ```

4. **Commit with a clear message**:
   ```bash
   git add .
   git commit -m "feat: describe your change"
   ```

5. **Push & Open a Pull Request**:
   ```bash
   git push origin feat/your-feature-name
   ```
   Open a pull request against `main` describing what changed, why it matters, and screenshots for UI updates.

## Reporting Issues

When opening an issue, please include:
- Steps to reproduce
- Expected vs. actual behavior
- Relevant error logs or screenshots
- Node.js version and OS

## Code of Conduct

Be respectful, constructive, and welcoming to all contributors.
