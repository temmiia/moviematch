<div align="center">

<img src="apps/web/public/branding/moviematch.svg" width="100" alt="MovieMatch logo" />

# MovieMatch

### Less scrolling. More watching.

[![MovieMatch CI](https://github.com/temmiia/moviematch/actions/workflows/ci.yml/badge.svg)](https://github.com/temmiia/moviematch/actions/workflows/ci.yml)

A full-stack social movie discovery and real-time group matchmaking platform.

Discover movies, swipe your favorites, and find the perfect movie to watch with friends.

<br />

![Next.js](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=nextdotjs)
![NestJS](https://img.shields.io/badge/NestJS-12-E0234E?style=flat-square&logo=nestjs)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-7-DC382D?style=flat-square&logo=redis&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-7-2D3748?style=flat-square&logo=prisma)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white)

![Unit Tests](https://img.shields.io/badge/Unit_tests-148-22C55E?style=flat-square)
![Playwright](https://img.shields.io/badge/E2E_scenarios-17-8B5CF6?style=flat-square)
![Version](https://img.shields.io/badge/version-1.0.0-8B5CF6?style=flat-square)

[Overview](#overview) |
[Screenshots](#screenshots) |
[Architecture](#architecture) |
[Getting Started](#getting-started) |
[Testing](#testing)

</div>

---

## Overview

MovieMatch solves a familiar problem: spending more time choosing a
movie than actually watching it.

The platform combines movie discovery, swipe-based interactions,
personal watchlists, and multiplayer matchmaking into a single
cinematic experience.

Users can create private rooms, invite friends, vote independently,
and receive a shared movie recommendation when everyone likes
the same title.

Built as an end-to-end software engineering portfolio project,
MovieMatch demonstrates modern full-stack development,
real-time communication, database design, authentication,
concurrency control, automated testing, and responsive UI design.

## Key capabilities

- Movie and TV show discovery powered by TMDB.
- Search, genre, release year, rating, and sorting filters.
- Swipe-based movie voting with gestures and keyboard controls.
- Personal watchlists with watched and unwatched statuses.
- Private multiplayer rooms with invitation codes.
- Real-time unanimous movie matching through Socket.IO.
- Personal statistics and activity history.
- Secure authentication with refresh token rotation.
- Responsive cinematic interface with reduced-motion support.

## Screenshots

### Landing Page

A cinematic introduction with custom branding and animated interactions.

![MovieMatch landing page](docs/screenshots/landing.png)

### Movie Discovery

Explore movies and TV shows using search, filters, and detailed metadata.

![Movie discovery dashboard](docs/screenshots/discover.png)

### Swipe Experience

Discover movies through intuitive like, dislike, and skip interactions.

![Movie swipe interface](docs/screenshots/swipe.png)

### Personal Watchlist

Save movies for later and track viewing progress.

![Personal watchlist](docs/screenshots/watchlist.png)

### Multiplayer Rooms

Create private rooms and invite friends using unique invitation codes.

![Multiplayer rooms](docs/screenshots/rooms.png)

### Match Celebration

Celebrate a shared movie selection when every participant votes LIKE.

![Match celebration](docs/screenshots/match.png)

### Profile and Analytics

Track personal activity, voting preferences, and watchlist statistics.

![Profile and analytics](docs/screenshots/profile.png)

### Mobile Experience

A responsive interface designed for smaller screens.

<div align="center">
  <img src="docs/screenshots/mobile.png" width="320" alt="MovieMatch mobile interface" />
</div>

## Architecture

MovieMatch uses a pnpm monorepo with independently organized
frontend and backend applications.

```mermaid
flowchart TD
    U[Web and Mobile Browsers]
    W[Next.js Frontend]
    A[NestJS REST API]
    S[Socket.IO Gateway]
    P[(PostgreSQL)]
    R[(Redis Cache)]
    T[TMDB API]

    U --> W
    W -->|REST and JWT| A
    W <-->|WebSocket| S
    S --> A
    A -->|Prisma ORM| P
    A -->|Cache| R
    A -->|Movie metadata| T

    classDef primary fill:#24163D,stroke:#8B5CF6,color:#FFFFFF
    classDef database fill:#172033,stroke:#60A5FA,color:#FFFFFF

    class W,A,S primary
    class P,R database
```

### Repository structure

```text
moviematch/
├── apps/
│   ├── api/
│   │   ├── prisma/
│   │   ├── scripts/
│   │   ├── src/
│   │   │   ├── auth/
│   │   │   ├── config/
│   │   │   ├── matching/
│   │   │   ├── movies/
│   │   │   ├── prisma/
│   │   │   ├── redis/
│   │   │   ├── rooms/
│   │   │   ├── swipes/
│   │   │   └── watchlist/
│   │   └── test/
│   └── web/
│       ├── e2e/
│       ├── public/
│       └── src/
│           ├── app/
│           ├── components/
│           ├── hooks/
│           ├── lib/
│           ├── providers/
│           ├── stores/
│           └── types/
├── docs/
│   └── screenshots/
├── docker-compose.yml
├── pnpm-workspace.yaml
└── package.json
```

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | Next.js 16, React 19, TypeScript |
| Styling | Tailwind CSS 4, shadcn/ui, Lucide |
| Animation | Motion |
| Server state | TanStack Query |
| Client state | Zustand |
| Forms | React Hook Form, Zod |
| Analytics UI | Recharts |
| Backend | NestJS 12, REST API |
| Database | PostgreSQL 17 |
| ORM | Prisma 7 |
| Caching | Redis 7, ioredis |
| Real-time communication | Socket.IO |
| Authentication | JWT, Argon2id, HttpOnly cookies |
| Testing | Vitest, Playwright |
| Code quality | ESLint, Oxlint, Prettier |
| Infrastructure | Docker Compose |
| Package management | pnpm workspaces |

## Engineering highlights

### Authentication and security

- Argon2id password hashing.
- Short-lived JWT access tokens.
- Cryptographically random refresh tokens.
- SHA-256 hashed refresh tokens in PostgreSQL.
- Atomic refresh token rotation using database transactions.
- HttpOnly and SameSite cookies.
- Secure cookies in production.
- Cross-tab authentication synchronization.
- HTTP security headers through Helmet.
- Request rate limiting and origin validation.
- Startup environment validation.
- Scheduled cleanup of expired refresh sessions.

### Real-time matchmaking

Every room has an independent voting session. Participants submit
LIKE, DISLIKE, or SKIP decisions for movies.

A match is created only when all room members like the same movie.

```mermaid
sequenceDiagram
    participant A as User A
    participant B as User B
    participant API as Matching Service
    participant DB as PostgreSQL

    A->>API: LIKE movie
    API->>DB: Save vote inside transaction
    DB-->>API: 1 of 2 likes
    API-->>A: Vote accepted

    B->>API: LIKE same movie
    API->>DB: Lock room and save vote
    DB-->>API: 2 of 2 likes
    API->>DB: Create match and update room
    API-->>A: Match found event
    API-->>B: Match found event
```

PostgreSQL row-level locking and transactional operations prevent
duplicate matches during concurrent voting.

Room states include WAITING, ACTIVE, MATCHED, and CLOSED.

### Performance and reliability

- Redis caching for external movie catalog requests.
- Canonical cache keys and configurable cache expiration.
- Graceful degradation when the cache is unavailable.
- Request timeouts and controlled retry behavior.
- Client-side query caching and invalidation.
- Debounced movie search.
- Pagination for large collections.
- Database indexes and composite uniqueness constraints.
- Automatic WebSocket reconnection and REST polling fallback.
- Skeleton loaders, error boundaries, and empty states.

## Getting started

### Prerequisites

- Node.js 26
- pnpm 12
- Docker and Docker Compose
- A TMDB API read access token

### 1. Clone the repository

```bash
git clone https://github.com/temmiia/moviematch.git
cd moviematch
```

### 2. Install dependencies

```bash
pnpm install --frozen-lockfile
```

### 3. Configure environment variables

Create the following local environment files:

- `.env` in the repository root.
- `apps/api/.env`.
- `apps/web/.env.local`.

Use the provided `.env.example` files where available.

Root environment:

```dotenv
POSTGRES_PASSWORD=your_local_database_password
```

Backend environment:

```dotenv
NODE_ENV=development
PORT=4000
DATABASE_URL=postgresql://moviematch:your_local_database_password@localhost:5432/moviematch
REDIS_URL=redis://localhost:6379
FRONTEND_URL=http://localhost:3000
JWT_SECRET=your_secure_random_secret
TMDB_ACCESS_TOKEN=your_tmdb_read_access_token
```

Generate a cryptographically random JWT secret:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Frontend environment:

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:4000/api
NEXT_PUBLIC_WS_URL=http://localhost:4000
```

The database password must match the value configured in the
PostgreSQL connection string. Never commit real environment
files or API credentials.

### 4. Start infrastructure

```bash
docker compose up -d
```

### 5. Apply database migrations

```bash
pnpm --filter api db:deploy
pnpm --filter api db:generate
```

### 6. Start the application

```bash
pnpm dev
```

| Service | URL |
| --- | --- |
| Web application | http://localhost:3000 |
| REST API | http://localhost:4000/api |
| Swagger documentation | http://localhost:4000/api/docs |
| Health check | http://localhost:4000/api/health |

## API overview

| Module | Base endpoint | Responsibility |
| --- | --- | --- |
| Health | `/api/health` | Service health |
| Authentication | `/api/auth` | Registration, login, refresh, logout |
| Movies | `/api/movies` | Discovery, search, genres, details |
| Swipes | `/api/swipes` | Voting, history, statistics |
| Watchlist | `/api/watchlist` | Saved titles and viewing status |
| Rooms | `/api/rooms` | Multiplayer room management |
| Matching | `/api/rooms/:id/votes` | Group voting and matchmaking |

Interactive API documentation is available through Swagger
in development mode.

The real-time gateway uses the `/matching` Socket.IO namespace.

## Testing

MovieMatch includes 148 backend unit tests and 17 Playwright
browser test scenarios, alongside dedicated API integration scripts.

### Backend unit tests

```bash
pnpm --filter api test
```

### Code coverage

```bash
pnpm --filter api exec vitest run --coverage
```

The HTML coverage report is generated at:

```text
apps/api/coverage/index.html
```

### API integration testing

With the local application running:

```bash
pnpm --filter api test:smoke
```

Additional integration scripts are available for refresh token
rotation and real-time multiplayer matching. These scripts use
local test accounts.

### Browser end-to-end testing

Install the Chromium test browser:

```bash
pnpm --filter web exec playwright install chromium
```

With the application running:

```bash
pnpm --filter web test:e2e public.spec.ts auth.spec.ts
pnpm --filter web test:e2e movies.spec.ts
pnpm --filter web test:e2e multiplayer.spec.ts
```

Allow the registration rate-limit window to reset between groups.

Browser tests cover registration, authentication, protected routes,
session persistence, movie discovery, bookmarking, swiping,
responsive layouts, and multiplayer match presentation.

Integration and browser tests should only run against a local
or dedicated test environment.

### Code quality and build

```bash
pnpm lint
pnpm build
pnpm --filter web exec tsc --noEmit
```

## Deployment considerations

The current MVP uses a single backend instance with in-memory
rate limiting and Socket.IO connections.

Horizontal scaling would require shared rate-limit storage,
a distributed Socket.IO adapter, and appropriate reverse-proxy
configuration.

Production deployments require HTTPS, secure environment variables,
persistent database storage, and a frontend/API configuration
compatible with the authentication cookie policy.

## Attribution

Movie and TV metadata and artwork are provided by
[The Movie Database (TMDB)](https://www.themoviedb.org/).

This product uses the TMDB API but is not endorsed or certified by TMDB.

## Author

Developed by [temmiia](https://github.com/temmiia).

---

<div align="center">

<img src="apps/web/public/branding/moviematch.svg" width="44" alt="" />

**MovieMatch**

Less scrolling. More watching.

</div>