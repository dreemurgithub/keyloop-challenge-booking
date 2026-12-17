# Keyloop service booking

A multi-tenant service-appointment booking API built with NestJS, CQRS, TypeORM and SQLite.

```bash
npm install
npm run infra:up     # start Redis and Kafka in Docker (see "Infrastructure" below)
npm run db:create    # create data/booking.sqlite (override with DB_PATH) and apply all migrations
npm run start:dev    # applies pending migrations, then runs src/main.ts with ts-node in watch mode on :3000
npm run start:worker:dev  # runs the appointment worker (src/worker/main/appointment.main.ts) in watch mode
npm run start:worker:payment:dev  # runs the payment worker (src/worker/main/payment.main.ts) in watch mode
npm run typecheck
npm run seed         # applies pending migrations, then adds demo tenants that don't exist yet
npm run seed -- --reset   # wipe the DB first, then seed
```

All dev scripts run the TypeScript sources directly through `ts-node`, so there is no build step.
`npm run build` / `npm start` are only for running the compiled `dist/`.

## Generate the demo database

The SQLite file is not committed (`data/` is in `.gitignore`), so generate it after cloning:

```bash
npm install
npm run infra:up                     # the seed boots the app context, which connects to Redis
npm run db:reset                     # create data/booking.sqlite from the migrations (drops existing tables)
npm run seed                         # add the demo tenants, resources, appointments and payments
```

`npm run seed -- --reset` does both of the last two steps in one go. To regenerate the demo data later,
run it again. Without `--reset`, `seed` only adds tenants that don't exist yet, so running it twice is safe.

The seed prints one line per tenant, ending with its id:

```
[Seed] Saigon Motors (Asia/Ho_Chi_Minh): … appointments (… confirmed, … pending payment, … cancelled, …) – tenant id 3f2c…
```

Send that id as the `x-tenant-id` header, or pick the tenant in the frontend. `GET /tenants` (no header needed)
also lists them. See "Database & migrations" below for what the seed creates. To use another file, set
`DB_PATH` for every command, e.g. `DB_PATH=data/demo.sqlite npm run seed -- --reset`.

## Infrastructure (Docker)

`docker-compose.yml` runs Redis (for BullMQ) and a single-node Kafka (KRaft, no ZooKeeper).
They are published on **non-default host ports**, so they don't clash with a Redis or Kafka
installed directly on the machine:

| Service | Host port (default) | Inside Docker | Override with |
|---------|---------------------|---------------|---------------|
| Redis   | `localhost:6380`    | `redis:6379`  | `REDIS_PORT`  |
| Kafka   | `localhost:9094`    | `kafka:9092`  | `KAFKA_PORT`  |

```bash
npm run infra:up     # docker compose up -d --wait (waits until both are healthy)
npm run infra:down   # stop them; data stays in the named volumes
docker compose down -v   # stop them and delete their data
```

The same commands work on Linux (Docker Engine), Windows and macOS (Docker Desktop). The compose file
uses only port mappings and named volumes, with no host networking and no bind mounts.
If you change a port, set the same variable for the app too, e.g. `REDIS_PORT=6390` for both
`docker compose` and `npm run start:dev`.

The app reads `REDIS_HOST` (default `localhost`), `REDIS_PORT` (default `6380`) and `KAFKA_BROKERS`
(default `localhost:9094`, comma-separated) from `src/shared/queue/queue.config.ts`.
Kafka carries the `Payment` topic (see "Payments" below). Only the workers use Kafka, not the API.

## Background jobs (BullMQ)

Jobs run in a **separate worker process**, not in the API. The API only adds jobs to queues.

```
src/worker/
  main/<group>.main.ts    one entry point per worker group, listing the queue modules it consumes
  worker-group.ts         WorkerGroup constants: the group names
  start-worker.ts         startWorker(group, queues): boots a Nest application context, no HTTP
  worker.module.ts        TypeORM + Redis connection + the given queue modules
  <name>/
    <name>.queue.ts           queue name, concurrency, job names, job payload type
    <name>.producer.ts        adds jobs to the queue (used by the API)
    <name>.process.ts         the BullMQ processor: runs the handler matching the job name
    <name>.service.ts         database operations the handlers use
    <name>-producer.module.ts registers the queue + producer; imported by the API module
    <name>-worker.module.ts   registers the queue + processor + service; loaded only by the worker
```

### Processes and concurrency

- **Which queues a group consumes:** its entry file in `src/worker/main/`. `appointment.main.ts` runs
  `startWorker(WorkerGroup.Appointment, [AppointmentWorkerModule])`, and `payment.main.ts` runs
  `startWorker(WorkerGroup.Payment, [PaymentWorkerModule])`.
- **Processes per group:** `instances` of that group's app in `ecosystem.config.js`, whose `script` is the
  group's compiled entry file (`dist/worker/main/<group>.main.js`).
- **Jobs at once per process:** the queue's concurrency constant, e.g. `APPOINTMENT_CONCURRENCY` (5) in
  `appointment.queue.ts`.

Right now: `worker-appointment` × 2 instances × 5 = at most 10 appointment jobs at the same time, and
`worker-payment` × 1 instance × 5 (`PAYMENT_CONCURRENCY`).

### PM2

`ecosystem.config.js` lists every process: `booking-api` (1 instance; keep it at 1 because of SQLite),
`booking-fe` (`vite preview` of the built `fe/dist` on :3001, proxying `/api/*` to :3000),
`worker-appointment` (2) and `worker-payment` (1). They run in fork mode. PM2 runs on the host and
reaches Redis and Kafka through the ports Docker publishes, `localhost:6380` and `localhost:9094`. PM2 is a dev dependency, so it
works on Windows too without a global install. PM2 runs the compiled `dist/` and `fe/dist/`. `pm2:start` and
`pm2:restart` build both first: `npm run build:all` runs `build` (backend, `tsc` → `dist/`) then `build:fe`
(`cd fe && npm run build` → `fe/dist/`). `dist/main.js` doesn't run migrations, so run `npm run db:migrate` after a schema change.

```bash
npm run infra:up      # Redis + Kafka first
npm run pm2:start     # build backend + frontend, then start the API, the frontend and every worker
npm run pm2:status
npm run pm2:logs
npm run pm2:restart   # build, then restart them
npm run pm2:stop      # stop them; pm2:delete removes them from PM2
```

To add a group: add its name to `WorkerGroup` in `worker-group.ts`, create `src/worker/main/<group>.main.ts`
calling `startWorker(WorkerGroup.<Name>, [...])`, then add an app with
`script: 'dist/worker/main/<group>.main.js'` and its `instances` to `ecosystem.config.js`.

`npm run start:worker:dev` and `npm run start:worker:payment:dev` run the workers from source in watch mode, for development.

The `appointment` queue is set up. Every job carries `{ tenantId, appointmentId }`. Jobs store ids only
and reload state when they run, and every DB read goes through the job's `tenantId`.
The job id is `<name>:<tenantId>:<appointmentId>`, so the same task isn't queued twice for one
appointment. Defaults: 3 attempts with exponential backoff. A job whose name has no handler fails
at once without retrying.

There are **no tasks yet**. To add one:

1. Add a name to `AppointmentJobName` in `appointment.queue.ts`, e.g. `SendReminder: 'send-reminder'`.
2. Add its handler to the `handlers` map in `appointment.process.ts`. Put DB access in `appointment.service.ts`.
3. Inject `AppointmentProducer` where the job should be created and call
   `enqueue(AppointmentJobName.SendReminder, { tenantId, appointmentId })`.

Both the API and the worker need Redis running. The worker opens the same SQLite file as the API.
SQLite allows one writer at a time across processes, and `UnitOfWork` only queues writes within one process.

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
   - saves a `PENDING_PAYMENT` appointment that holds both, and its payment as `pending`. It returns `409` if no
     bay or no qualified technician is free. `PENDING_PAYMENT` and `CONFIRMED` appointments both hold their slot.
4. Pay it (see "Payments"). A successful payment makes it `CONFIRMED`, a rejected one `CANCELLED`.
5. `GET /appointments?page=&limit=` (paginated, with relations), `GET /appointments/:id` (with relations),
   `POST /appointments/:id/cancel` (frees the slot and rejects a payment that is still open).

## Payments

Each appointment has one `Payment` row (`payments` table): `tenantId`, `appointmentId`, `status` and `requestTime`.

| Status    | Meaning                                                                          |
|-----------|----------------------------------------------------------------------------------|
| `pending` | waiting for the customer to pay, or a pay request is being processed             |
| `failed`  | the last pay request failed; the customer can pay again                          |
| `success` | paid: the appointment becomes `CONFIRMED`. Final.                                |
| `reject`  | rejected, or the wait limit was reached: the appointment becomes `CANCELLED`. Final. |

Routes, all under `x-tenant-id`. pay, wait and reject only queue a job on the `payment` BullMQ queue and answer
`202`. They return `409` once the payment is `success` or `reject`.

- `GET /appointments/:id/payment`: the payment. The frontend polls it every 5 s (react-query `refetchInterval`) while it is open.
- `POST /appointments/:id/payment/pay`: sets the payment back to `pending` and queues `pay`. The worker waits
  3 seconds, then sets `success` or `failed` at random (50%). After `failed`, pay again.
- `POST /appointments/:id/payment/wait`: queues `wait`: `requestTime` + 1 (it starts at 1). Reaching 3 sets `reject`.
- `POST /appointments/:id/payment/reject`: queues `reject`: sets `reject`.

```
API ──BullMQ "payment"──▶ worker-payment ──writes──▶ payments
                               │
                               └──Kafka "Payment"──▶ worker-appointment (consumer group "worker-appointment")
                                                         └──writes──▶ appointments: success → CONFIRMED, reject → CANCELLED
```

After each job, `worker-payment` publishes the payment's current state on the Kafka topic `Payment`, keyed by
`appointmentId`, so messages for one appointment stay in order:

```json
{ "tenantId": "…", "appointmentId": "…", "status": "pending | failed | reject | success", "requestTime": 1 }
```

`worker-appointment` consumes it in the consumer group `worker-appointment`, so each message is handled once
across its processes. It changes only appointments still in `PENDING_PAYMENT`, so a repeated or late message
does nothing. Every payment write is one guarded `UPDATE`, so a payment that is `success` or `reject` never
changes again. A pay job that is still waiting or running for an appointment isn't queued twice (BullMQ
deduplication), so a double click charges once. Settings are in `src/worker/payment/payment.queue.ts`
(`PAY_DELAY_MS`, `PAY_FAILURE_RATE`) and `MAX_PAYMENT_REQUEST_TIME` in `payment-status.enum.ts`.

The seed marks most seeded appointments as paid directly in the database and leaves some pending for the demo.

**Concurrency:** `UnitOfWork` runs write transactions one at a time. SQLite has a single writer, and
TypeORM's SQLite driver shares one connection. So no booking can commit between another booking's
availability check and its insert. A multi-instance deployment on Postgres would need row locks or an
exclusion constraint instead.

## Tests (Jest)

Integration tests in `test/`, against the real Redis and Kafka and real worker processes. They use their own
database, `data/test.sqlite` (`DB_PATH`), so `data/booking.sqlite` is never touched.

```bash
npm run infra:up       # Redis + Kafka must be up
npm test               # ~1.5 min
```

Files run one at a time, in name order (`test/sequencer.js`):

| File | Checks |
|------|--------|
| `01-infra.spec.ts` | the Docker containers are healthy, Redis answers, a Kafka message makes a round trip |
| `02-seed.spec.ts` | `seed --reset` creates every tenant, its resources, appointments in every status with matching payments; a second run adds nothing. The later files book on these tenants |
| `03-booking.spec.ts` | bookings of one slot get distinct bays and qualified technicians, then `409` (no bay, or no technician); back-to-back is allowed; cancelling frees the slot; no bay or technician is held twice anywhere in the DB |
| `04-payment.spec.ts` | a successful pay job confirms the appointment through worker-payment → Kafka → worker-appointment; a failed one leaves it pending |
| `05-worker-crash.spec.ts` | worker-appointment is killed (SIGKILL), the payment still succeeds, and the appointment is confirmed once worker-appointment restarts |

`PayAppointmentCommand` takes an optional `forcedResult` (`success` or `failed`) that the pay job uses instead of a
random result. Only the tests pass it; the API never does. 04 and 05 start their own workers on the same
queues and Kafka group as PM2's, so they stop the online PM2 worker apps (`worker-appointment`,
`worker-payment`) in `beforeAll` and start them again in `afterAll`; the API and the frontend keep running.
A worker started any other way (`start:worker:dev`) makes them fail with an error saying so. `npm test` runs Jest with `--experimental-vm-modules`, because
NestJS 12 is ESM-only.

## Layout

```
src/shared/
  database/       BaseEntity, TenantScopedEntity, UnitOfWork, findInTenantOrFail
  tenancy/        TenantGuard, @CurrentTenant()
  time/           timezone helpers (luxon)
  modules/<name>/ entity, controller, dto/, cqrs/commands/*.command.ts, cqrs/queries/*.query.ts
  queue/          shared BullMQ (Redis) connection and Redis/Kafka settings
  kafka/          KafkaService (kafkajs: producer, consumers, topic setup) and the Payment topic's message type
src/worker/       worker processes: groups config, queue producers, processors, Kafka consumers and their DB services
```

Each command or query has its own file, together with its handler.

## AI Collaboration Narrative

The whole project was built with Claude Code (an AI coding agent) in about a day, over a dozen short
sessions. I wrote the requirements, made the architecture decisions and reviewed each result. The agent wrote
the code, ran the commands and fixed the problems I pointed out. The git history follows those sessions.

### Strategy: fix the rules first, then work in small slices

- **Rules in `CLAUDE.md` before any code.** The first commit includes a five-line `CLAUDE.md` that the agent
  reads at the start of every session: NestJS + TypeScript + SQLite, a `tenantId` on every entity, CQRS
  under `shared/modules/<module>/cqrs`, one command or query per file, and "run typecheck when you finish".
  These are the decisions I didn't want the agent to make again in each session, and the code follows them
  throughout.
- **The core domain first, from the challenge text.** The first prompt was the challenge's core
  requirements (resource-constrained booking, availability of both a bay and a qualified technician, a
  persistent appointment), plus my own constraints: tenants have a company name and a timezone, and every
  entity has `id` (uuid), `createdAt`, `updatedAt` and `deletedAt`. That produced the multi-tenant booking API.
- **Then one feature per session.** Each later session had a single goal: migration and reset scripts,
  pagination, URL routing in the frontend, the day-availability calendar, Docker + BullMQ, PM2, the Kafka
  payment flow, the demo seed, the Jest tests. A narrow prompt gives a diff I can actually review, and a
  fresh session keeps the agent's context on the task at hand.
- **I specify the shape, not only the feature.** For infrastructure I told the agent the structure I
  wanted instead of letting it choose, e.g. for the queues: "`file.service.ts` handles the database,
  `file.producer.ts` creates the task, `file.process.ts` runs the task by name", job payloads of
  `tenantId + appointmentId` only, and non-default Redis/Kafka ports so it also runs next to local
  installs and on Windows. For payments I wrote out the Kafka topic, its message fields, the statuses,
  the consumer group, the 50% failure rate and the 5-second frontend polling.
- **Scope kept in check.** I said what *not* to build when that mattered: "set up the queue, but don't
  add any task for now"; the frontend's add buttons were disabled for a demo build and put back later.

### Verifying and refining the output

I read every diff before committing, and a lot of the iteration was me pushing back on code that worked but
that I didn't want to keep. Some examples from the history:

- **Architecture violations.** `check-availability.query.ts` called a service directly. I asked the agent
  to have queries compose other queries instead and to fix every place with the same problem
  (`update cqrs command`), which led to `find-free-service-bays`, `find-free-qualified-technicians` and
  `get-day-schedule` as separate queries.
- **Readability.** The agent's overlap check was one generic SQL-building helper. It was probably
  correct but hard to read, so I asked for three explicit subqueries.
- **Over-engineering.** The first worker bootstrap picked its queues from a `WORKER_GROUP` environment
  variable with a runtime lookup table. I found it strange and asked for hard-coded constants
  (`APPOINTMENT_QUEUE`, `WorkerGroup`) and one entry file per group in `src/worker/main/`. I also moved the
  workers out of the API modules into their own `src/worker/` folder, since they run as separate processes.
- **Questioning, not trusting.** When a build script looked off (`npm run build && npm --prefix fe run build`),
  I asked whether it was actually correct and made it explicit (`build:all` → `build` + `build:fe`).
  When the agent added a test-only namespace mechanism to the queue config, I asked what it was for and
  had it removed in favour of a simpler change.
- **Real tools over home-made ones.** The first test attempt was a custom runner. I asked for Jest.
- **Running things myself.** I ran the stack (PM2, Docker, the frontend) and fed real failures back to the
  agent: a `KafkaJSConnectionError` from the PM2 logs (`fix kafka connect`), and the failing Jest
  output. When the agent's fix was "stop PM2 by hand before testing", I rejected it: the tests now stop and
  restart the PM2 workers themselves, and hard-delete the appointments they create (`delete test appointment`).
- **Docs as part of the change.** I asked for the README to be updated together with the code
  (`gen:api` being dev-only, how to generate the demo database, Docker ports, PM2), so the instructions
  match what the code does.

### How the final quality was ensured

- **Typecheck on every change.** `CLAUDE.md` makes `npm run typecheck` the agent's last step in every
  session, and the frontend has its own typecheck. The frontend API client is typed from the backend's
  generated OpenAPI schema (`gen:api`), so a DTO change that breaks the frontend fails to compile.
- **Integration tests against the real system.** The Jest suite runs against real Redis, Kafka and worker
  processes instead of mocks, because the risky parts are between the processes: double-booking a bay or
  technician, a payment confirming an appointment through BullMQ → worker-payment → Kafka →
  worker-appointment, and recovering after the appointment worker is killed with `SIGKILL`. The tests use
  their own database file, so the demo data stays as it is.
- **Deterministic tests without changing behaviour.** The pay job's 50% random result is overridden only in
  tests, through an optional `forcedResult` the API never sends.
- **Rules that make bugs harder to write.** Tenant isolation lives in shared code (`TenantScopedEntity`,
  `TenantGuard`, `findInTenantOrFail`), write transactions run one at a time through `UnitOfWork`, and every
  payment write is a single guarded `UPDATE`, so the correctness rules don't depend on each new handler
  getting them right.
- **Manual demo check.** The seed creates three tenants in different timezones with appointments in every
  status, and I went through the booking and payment flows in the frontend before each commit.
