# E-commerce Platform

A production-style e-commerce application — not a CRUD demo. Built to show how the pieces of
a real storefront fit together: caching, inventory concurrency, payment reconciliation via
webhooks, RBAC, optimistic UI, and a full test pyramid.

## Stack

| Layer      | Choice                                                             |
|------------|---------------------------------------------------------------------|
| Frontend   | Next.js 14 (App Router), TypeScript, Tailwind CSS, React Query, Zustand |
| Backend    | Next.js Route Handlers (REST), NextAuth (JWT sessions), Zod validation |
| Database   | PostgreSQL via Prisma ORM                                          |
| Cache      | Redis (cache-aside for product listings, rate limiting)            |
| Payments   | Stripe (PaymentIntents + webhooks)                                  |
| Testing    | Vitest (unit + integration), Playwright (E2E)                       |
| Infra      | Docker, Docker Compose, GitHub Actions CI/CD                        |

## Why this isn't a toy CRUD app

- **Inventory correctness under concurrency** — stock reservation uses a conditional
  `UPDATE ... WHERE quantityAvailable >= qty` inside a DB transaction (see
  `src/lib/services/inventory-service.ts`), so two simultaneous checkouts for the last
  unit can't both succeed. Covered by a concurrency-specific integration test.
- **Payment state lives in Stripe, reconciled via webhook** — the order is created
  `PENDING`, a PaymentIntent is issued, and only the signature-verified webhook
  (`/api/webhooks/stripe`) flips the order to `PAID` and commits inventory. The client
  confirming payment is never trusted on its own.
- **Cache-aside + targeted invalidation** — product listings are cached in Redis for 60s,
  keyed by the full query shape; writes invalidate `products:list:*` rather than the whole
  cache.
- **RBAC enforced twice** — at the edge in `middleware.ts` (route-level redirect) and again
  in every mutating API route via `requireAuth(minRole)`, since middleware alone is not a
  substitute for server-side authorization checks.
- **Optimistic UI with reconciliation** — cart mutations update Zustand state immediately
  and reconcile with the server via React Query's `onSettled`, so the UI never blocks on a
  round trip but also never drifts permanently from server truth.

## Getting started

```bash
cp .env.example .env.local   # fill in Stripe test keys
docker compose up -d postgres redis
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

Seeded accounts:
- `admin@shop.dev` / `Admin123!` (ADMIN)
- `customer@shop.dev` / `Customer123!` (CUSTOMER)

For Stripe webhooks locally: `stripe listen --forward-to localhost:3000/api/webhooks/stripe`.

### Full stack via Docker

```bash
docker compose up --build
```

## Testing

```bash
npm run test              # unit tests (Vitest + Testing Library)
npm run test:coverage     # unit tests with coverage report
npm run test:integration  # integration tests against real Postgres/Redis (docker compose up -d postgres redis first)
npm run test:e2e          # Playwright E2E (builds and boots the app automatically)
```

- **Unit tests** (`tests/unit`): pure functions (formatting, validation schemas), the Zustand
  cart store, and component behavior/accessibility (Button, etc.) via Testing Library.
- **Integration tests** (`tests/integration`): exercise real Prisma queries against Postgres —
  most importantly, the concurrent stock-reservation race test.
- **E2E tests** (`tests/e2e`): Playwright across Chromium/WebKit/mobile viewport — browsing,
  cart, login, RBAC-gated admin routes, and basic accessibility assertions (alt text, heading
  structure, keyboard focus).

## API documentation

See [`docs/openapi.yaml`](docs/openapi.yaml) — a complete OpenAPI 3.0 spec. View it with any
Swagger UI (e.g. `npx @redocly/cli preview-docs docs/openapi.yaml`).

## Project structure

```
src/
  app/                 # App Router pages + API route handlers
    api/                 # REST endpoints (auth, products, cart, checkout, orders, admin, webhooks)
    (auth)/              # login/register route group
    products/, cart/, checkout/, orders/, admin/
    providers/           # React Query / NextAuth / Toast context providers
  components/
    ui/                  # Reusable, accessible primitives (Button, Input, Modal, Skeleton...)
    products/, cart/, layout/
  lib/
    services/            # Business logic: product/cart/order/inventory services
    db.ts, redis.ts, auth.ts, rbac.ts, stripe.ts, validations.ts
  hooks/                 # useCart, useInfiniteProducts, useInfiniteScroll, useDebounce
  store/                 # Zustand cart store (optimistic UI)
prisma/                # Schema + seed script
tests/
  unit/, integration/, e2e/
docs/
  openapi.yaml
.github/workflows/     # CI (lint/typecheck/unit/integration/e2e/docker-build) + deploy
```

## Performance notes

- Route Handlers use Prisma `select`/`include` scoping instead of over-fetching.
- Product images use `next/image` with responsive `sizes` and AVIF/WebP formats.
- Infinite scroll uses cursor pagination (`id`-based `cursor`/`skip`) rather than
  offset pagination, which stays fast as the catalog grows and doesn't skip/duplicate
  rows when items are inserted between page loads.
- `output: 'standalone'` in `next.config.js` keeps the production Docker image small.
- Redis-backed rate limiting protects `/api/auth/register` and `/api/checkout` from abuse.

## What's intentionally out of scope

This is a reference implementation, not a live production deployment: it doesn't include
things like a real search index (Elasticsearch/Algolia), a CDN/image-optimization pipeline,
multi-region DB replicas, a full admin CMS, or SOC2-grade audit logging. The architecture
(services layer, cache-aside pattern, transactional inventory, webhook-driven payment state)
is built so those can be added without a rewrite.

## License

MIT — use this as a starting point for your own project.
