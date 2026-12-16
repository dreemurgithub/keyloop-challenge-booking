# Keyloop service booking

A multi-tenant service-appointment booking API built with NestJS, CQRS, TypeORM and SQLite.

```bash
npm install
npm run db:create    # create data/booking.sqlite (override with DB_PATH) and apply all migrations
npm run start:dev    # applies pending migrations, then runs src/main.ts with ts-node in watch mode on :3000
npm run typecheck
npm run seed         # applies pending migrations, then adds demo tenants that don't exist yet
npm run seed -- --reset   # wipe the DB first, then seed
```

All dev scripts run the TypeScript sources directly through `ts-node`, so there is no build step.
`npm run build` / `npm start` are only for running the compiled `dist/`.

## Database & migrations

The schema is managed by TypeORM migrations in `src/shared/database/migrations/` (TypeScript).
`synchronize` is off. Every tool shares one connection config, `src/shared/database/data-source.ts`.

```bash
npm run db:create                    # create the DB file if missing and apply every migration
npm run db:reset                     # drop every table, then rebuild from migrations (deletes all data)
npm run db:migrate                   # apply pending migrations
npm run db:revert                    # undo the last applied migration
npm run migration:generate           # prompts for a name, diffs entities vs. DB, writes <timestamp>-<Name>.ts
npm run migration:generate -- AddVehicleColor   # same, with the name given up front
```

After you change an entity: run `db:migrate` so the DB is current, then `migration:generate`. Review the
generated file and commit it.

The seed (`src/seed/`) creates three tenants in different timezones: Saigon Motors (Asia/Ho_Chi_Minh),
London Auto Group (Europe/London) and Pacific Car Care (America/Los_Angeles). Each has dealerships,
bays, technicians with mixed qualifications, customers, vehicles, and appointments over the next 10
working days. Appointments go through the normal `CreateAppointmentCommand`, so they follow the same
availability rules. A few are cancelled so both statuses show up.

API docs (Swagger UI): http://localhost:3000/docs. The OpenAPI JSON is at `/docs/json`.

## Frontend (`fe/`)

React + TypeScript + Vite. The dev server runs on http://localhost:3001 and proxies `/api/*` to the
backend on :3000. Set `API_TARGET` to point the proxy somewhere else.

```bash
cd fe
npm install
npm run dev          # backend must be running on :3000
npm run gen:api      # regenerate src/api/schema.d.ts from the running backend's Swagger spec
npm run typecheck
```

The API client (`fe/src/api/client.ts`) is typed from the generated OpenAPI schema using `openapi-fetch`.
After you change a DTO or entity, run `gen:api` so the frontend picks up the change.

`gen:api` is for development only. It fetches the spec from a backend running locally at
`http://localhost:3000/docs/json` and rewrites `fe/src/api/schema.d.ts`, so start the backend first.
The generated file is committed, and neither the build nor the dev server runs `gen:api`. It produces
types only, with no runtime code. Don't edit `schema.d.ts` by hand: the next run overwrites it.

Pages have their own URLs (`react-router`, paths in `fe/src/routes.ts`): `/book`, `/appointments` and
`/setup/{dealerships,service-types,service-bays,technicians,customers,vehicles}`. List pages keep the
page number and filters in the query string, e.g. `/appointments?dealershipId=…&page=2`.
Any static host serving the build must fall back to `index.html` for unknown paths.
The backend also allows CORS from `http://localhost:3001` (override with `CORS_ORIGINS`), for clients
that call it directly instead of going through the proxy.

## Tenancy

- `POST /tenants` `{ companyName, timezone }` creates a tenant. `timezone` is an IANA zone, such as `Europe/London`.
- Every other endpoint requires an `x-tenant-id: <tenant uuid>` header.
  `TenantGuard` rejects missing, malformed or unknown ids.
- Every entity except `Tenant` extends `TenantScopedEntity` (`id`, `createdAt`, `updatedAt`, `deletedAt`, `tenantId`),
  and every query filters by `tenantId`. An id from another tenant returns 404.
- A `startTime` with an offset (`2030-01-07T09:00:00Z`) is used as given. A `startTime` without one
  (`2030-01-07T09:00`) is read as local time in the tenant's timezone. Times are stored in UTC.
  Responses add `startTimeLocal` and `endTimeLocal` in the tenant's timezone.

## Booking flow

1. Set up resources: `POST /dealerships`, `/service-types` (`durationMinutes`), `/service-bays`, `/technicians`
   (`serviceTypeIds` = qualifications), `/customers`, `/vehicles`.
2. `GET /appointments/availability?dealershipId=&serviceTypeId=&startTime=` previews the free bays and the
   free qualified technicians.
3. `POST /appointments` `{ customerId, vehicleId, serviceTypeId, dealershipId, startTime, notes? }` does the following
   in a single transaction:
   - checks that every reference exists in the tenant and that the vehicle belongs to the customer
   - finds a service bay **and** a qualified technician with no confirmed appointment overlapping
     `[start, start + duration)`. Back-to-back appointments are allowed.
   - saves a `CONFIRMED` appointment that holds both. It returns `409` if no bay or no qualified technician is free.
4. `GET /appointments?page=&limit=` (paginated, with relations), `GET /appointments/:id` (with relations), `POST /appointments/:id/cancel` (frees the slot).

**Concurrency:** `UnitOfWork` runs write transactions one at a time. SQLite has a single writer, and
TypeORM's SQLite driver shares one connection. So no booking can commit between another booking's
availability check and its insert. A multi-instance deployment on Postgres would need row locks or an
exclusion constraint instead.

## Layout

```
src/shared/
  database/       BaseEntity, TenantScopedEntity, UnitOfWork, findInTenantOrFail
  tenancy/        TenantGuard, @CurrentTenant()
  time/           timezone helpers (luxon)
  modules/<name>/ entity, controller, dto/, cqrs/commands/*.command.ts, cqrs/queries/*.query.ts
```

Each command or query has its own file, together with its handler.
