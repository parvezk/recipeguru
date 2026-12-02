# RecipeGuru

A full-stack recipe discovery app backed by Neon PostgreSQL.

> See [`spec+design.md`](./spec+design.md) for the full product spec and architecture diagrams.

## Stack

| Layer            | Choice                                                                                                     |
| ---------------- | ---------------------------------------------------------------------------------------------------------- |
| Database         | **Neon PostgreSQL** via [Vercel Marketplace Neon integration](https://vercel.com/marketplace/neon)          |
| Schema & queries | **[Drizzle ORM](https://orm.drizzle.team/)** + `drizzle-kit` for migrations                                |
| API              | **Node.js + Express** (`pg` pool + `drizzle-orm/node-postgres`)                                            |
| Web              | **Next.js** (App Router), **Tailwind CSS**, **shadcn/ui**                                                  |

## Architecture & Authentication

`Browser → Next.js → Express API → Neon PostgreSQL`

- **Browser** never holds DB credentials; **Next.js** calls **Express** via `fetch` (`NEXT_PUBLIC_API_URL`).
- **Express** owns the `pg` connection pool and Drizzle instance.
- **DB connection:** the Neon integration adds `DATABASE_URL` to the Vercel project; `pg` connects with it (SSL is set in the URL).
- **Aurora backup:** the app started on Amazon Aurora PostgreSQL with RDS IAM auth. That code is kept in `lib/db/aurora.ts`; set `DB_PROVIDER=aurora` (with `PGHOST`, `PGPORT`, `PGUSER`, `AWS_REGION`, `AWS_ROLE_ARN`) to use it, and `npm run db:token` prints an IAM token for GUI clients.

## Getting Started

### 1. Install & pull environment

```bash
npm install
vercel link && vercel env pull   # writes .env.local
```

Required environment variables:

- **API / DB:** `DATABASE_URL` (from the Neon integration, plus `CORS_ORIGIN`, `PORT`)
- **Web:** `NEXT_PUBLIC_API_URL` (e.g. `http://localhost:4001`)
- **Optional:** Sentry DSNs, `NEXT_PUBLIC_POSTHOG_KEY`

### 2. Database & migrations

Core tables: `recipes`, `recipes_photos`, `ingredients`, `recipe_ingredients`.

```bash
npm run db:test          # verify the Neon connection
npm run db:setup         # initialize schema & seed data
npm run db:studio        # inspect database rows
npx drizzle-kit generate # generate migration SQL from schema
npx drizzle-kit migrate  # apply migrations
```

See [`docs/database-cli-guide-recipeguru.md`](./docs/database-cli-guide-recipeguru.md) and [`docs/database-cli-guide-shared.md`](./docs/database-cli-guide-shared.md) for CLI and `psql` usage.

### 3. Run locally

```bash
npm run dev              # Next.js on http://localhost:3000
```

Once the `apps/api` and `apps/web` workspaces are split:

```bash
cd apps/api && npm run dev   # Express on http://localhost:4001
cd apps/web && npm run dev   # Next.js on http://localhost:3000
```

## API Routes

| Method | Path                  | Purpose                                                     |
| ------ | --------------------- | ----------------------------------------------------------- |
| GET    | `/api/recipes/search` | List recipes (`recipe_id`, `title`, poster `url`)           |
| GET    | `/api/recipes/:id`    | Single recipe (`title`, `body`, `photos[]`, `ingredients[]`) |
| GET    | `/api/ingredients`    | *(Backlog)* Filter by type or paginated search (5/page + `total_count`) |

## License

Use the license file at the repository root once added. Attribute third-party code per its own license when vendored or copied.

