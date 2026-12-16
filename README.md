# Keyloop service booking

A multi-tenant service-appointment booking API built with NestJS, CQRS, TypeORM and SQLite.

```bash
npm install
npm run start:dev    # http://localhost:3000, DB at data/booking.sqlite (override with DB_PATH)
npm run typecheck
npm run seed         # demo tenants; skips ones that already exist
npm run seed -- --reset   # wipe the DB first, then seed
```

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
4. `GET /appointments`, `GET /appointments/:id` (with relations), `POST /appointments/:id/cancel` (frees the slot).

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
