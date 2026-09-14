# Persistence (Prisma + PostgreSQL)

This folder owns the Brain Agriculture v2 persistence schema for Story 1.2.

## Layout

- `schema.prisma` — Prisma models for `Producer`, `Farm`, `Harvest`, `Crop`, and `HarvestCrop`
- `migrations/` — versioned Prisma Migrate SQL, including minimal custom `CHECK` constraints and `NUMERIC` without typmod
- `seed.mjs` — optional demonstrative seed for local dashboard exploration

## Custom SQL in migrations

Prisma Schema Language does not express PostgreSQL `CHECK` constraints. The initial migration therefore adds the Data Engineer gate constraints by hand after the generated DDL, and rewrites area columns to `NUMERIC` without precision/scale when Prisma emits `DECIMAL(65,30)`.

Named constraints of record:

- `producers_document_digits_check`
- `producers_name_not_blank_check`
- `farms_name_not_blank_check`
- `farms_city_not_blank_check`
- `farms_state_not_blank_check`
- `farms_areas_finite_check`
- `farms_areas_non_negative_check`
- `farms_area_allocation_check`
- `harvests_label_not_blank_check`
- `harvests_label_key_not_blank_check`
- `crops_name_not_blank_check`
- `crops_normalized_name_not_blank_check`

## Local commands

From the repository root, with Node 24 and Compose PostgreSQL available:

```bash
docker compose up -d postgres
cp .env.example .env   # if needed
npm run prisma:generate
npm run prisma:migrate:deploy
npm run prisma:seed
npm run test:persistence
```

`npm run prisma:seed` is idempotent (skips if demo producers already exist). Use `SEED_FORCE=1` to truncate domain tables and reseed.

Area columns remain PostgreSQL `NUMERIC` without typmod. Application/API validation limits new writes to at most **2 fractional digits** ([ADR-004](../../../docs/architecture/decisions/004-input-constraints-and-area-scale.md)); that ceiling is not enforced by DDL.

Use a dedicated `SHADOW_DATABASE_URL` for `prisma migrate dev`. Never point the shadow database at the application database.
