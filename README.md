# My Songs — API

REST API for **My Songs**, a music app where users browse a song catalog, build their own playlists and listen to songs through YouTube / Spotify embeds.

Frontend: [`MySongs_project`](https://github.com/HeywoodFloyd918/MySongs_project) (React + Redux Toolkit).

**Live demo:** https://d2tcom6qw1gdl2.cloudfront.net (demo account `user@example.com` / `user12345`)
Deployed on AWS (CloudFront + S3 + EC2 with Docker Compose, SSM, IAM): see [DEPLOY.md](DEPLOY.md).

## Tech stack

- **Node.js + Express** + **TypeScript** (strict mode)
- **PostgreSQL** + **Prisma ORM** (migrations, seed)
- **Zod**: validation of env variables and request body / query / params
- **JWT auth**: short-lived access token + refresh token in an `httpOnly` cookie
  - refresh-token rotation and **reuse detection** (a reused token revokes all sessions of the user)
  - refresh tokens are stored in the DB as SHA-256 hashes only
  - passwords hashed with **bcrypt**
- Roles **USER / ADMIN**, ownership checks on playlists
- **helmet**, **CORS**, **express-rate-limit** on auth endpoints
- **pino** structured logging
- **Vitest + Supertest**: unit and integration tests

## Architecture

Every feature module follows the same layered structure:

```
src/
├── app.ts / server.ts            # Express app and HTTP server with graceful shutdown
├── config/                       # env (validated with zod), logger
├── infrastructure/database/      # Prisma client
├── modules/
│   ├── auth/                     # register, login, refresh, logout, me
│   ├── songs/                    # public song catalog with search
│   └── playlists/                # CRUD and songs inside a playlist
│       ├── *.routes.ts           # routing, middleware, dependency wiring
│       ├── *.controller.ts       # HTTP layer (req/res only)
│       ├── *.service.ts          # business logic and access rules
│       ├── *.repository.ts       # data access (Prisma)
│       └── *.schemas.ts          # zod request schemas
└── shared/                       # errors, middleware (auth, validate, error handler), utils
```

## Running with Docker

```bash
cp .env.docker.example .env.docker      # set the passwords and secrets
docker compose --env-file .env.docker up -d --build
docker compose --env-file .env.docker run --rm tools npm run db:seed   # once
```

## Getting started

Requirements: **Node.js 20+** and **PostgreSQL 14+**.

```bash
npm install
cp .env.example .env          # then put your DATABASE_URL and JWT secrets in it
npm run db:generate           # generate the Prisma client
npm run db:migrate            # create tables (dev). In production: npm run db:deploy
npm run db:seed               # 50 songs, two demo users, one demo playlist
npm run dev                   # http://localhost:3222
```

### Demo accounts (created by the seed)

| Email               | Password     | Role  |
|---------------------|--------------|-------|
| `user@example.com`  | `user12345`  | USER  |
| `admin@example.com` | `admin12345` | ADMIN |

The admin password above is for local use only. The live demo sets its own through `SEED_ADMIN_PASSWORD`.

### Scripts

| Script                | Description                              |
|-----------------------|------------------------------------------|
| `npm run dev`         | dev server with hot reload (tsx watch)   |
| `npm run build`       | compile TypeScript to `dist/`            |
| `npm start`           | run the compiled build                   |
| `npm run typecheck`   | type check without emitting files        |
| `npm test`            | run all tests                            |
| `npm run db:migrate`  | create / apply migrations (dev)          |
| `npm run db:deploy`   | apply migrations (production)            |
| `npm run db:seed`     | seed the database                        |
| `npm run db:reset`    | drop the DB, re-apply migrations and seed |
| `npm run db:studio`   | Prisma Studio                            |

## API

All endpoints are under `/api`. Errors share one format:

```json
{ "success": false, "error": { "code": "NOT_FOUND", "message": "...", "details": {} } }
```

### Auth: `/api/auth`

| Method | Path        | Auth    | Description |
|--------|-------------|---------|-------------|
| POST   | `/register` | –       | `{ email, password }` → `{ accessToken, user }` and sets the refresh cookie |
| POST   | `/login`    | –       | `{ email, password }` → `{ accessToken, user }` and sets the refresh cookie |
| POST   | `/refresh`  | cookie  | rotates the refresh token → `{ accessToken }` |
| POST   | `/logout`   | cookie  | deletes the refresh token, clears the cookie (204) |
| GET    | `/me`       | Bearer  | → `{ user }` |

### Songs: `/api/songs` (public)

| Method | Path | Description |
|--------|------|-------------|
| GET    | `/`  | list of songs. Optional `?find_name=` and `?find_artist=` (case-insensitive substring search) |

### Playlists: `/api/playlists` (Bearer token required)

A regular user sees and edits only their own playlists. An admin has access to all of them. Someone else's playlist returns **404**, so the API does not reveal that it exists.

| Method | Path                    | Description |
|--------|-------------------------|-------------|
| GET    | `/`                     | your playlists (all playlists for an admin) |
| GET    | `/admin/all`            | all playlists (ADMIN only) |
| GET    | `/:id`                  | one playlist |
| POST   | `/`                     | `{ name }`: create (gets a random color) |
| PATCH  | `/:id`                  | `{ name?, color? }`: rename / recolor (`color` is `"r, g, b"`) |
| DELETE | `/:id`                  | delete a playlist |
| POST   | `/:id/songs`            | `{ songId }`: add a song |
| DELETE | `/:id/songs/:songId`    | remove a song |

## Tests

```bash
npm test
```

Unit tests cover `AuthService` (token rotation, reuse detection, credentials) and `PlaylistsService` (access control, conflicts). Integration tests cover the routes, auth middleware, validation and error handling. Prisma is mocked, so tests do not need a database.
