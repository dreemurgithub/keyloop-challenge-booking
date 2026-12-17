# System Design: Keyloop Service Booking

A multi-tenant API for booking vehicle service appointments at dealerships. A booking must reserve a
**service bay** and a **technician qualified for the service type** for the whole slot. Payment is
handled asynchronously, and its outcome confirms or cancels the appointment.

This document covers the architecture as it is built in this repository. It also lists the changes a
production deployment would need.

---

## 1. Architecture diagram

```mermaid
flowchart LR
    subgraph Client
        FE["Frontend (React + Vite)<br/>:3001"]
    end

    subgraph API["booking-api (NestJS, 1 process)"]
        GUARD["TenantGuard<br/>x-tenant-id"]
        CTRL["Controllers"]
        CQRS["CQRS bus<br/>Commands / Queries"]
        UOW["UnitOfWork<br/>(serialised writes)"]
        PROD["BullMQ producers"]
    end

    subgraph Infra["Docker infrastructure"]
        REDIS[("Redis<br/>BullMQ queues")]
        KAFKA[("Kafka (KRaft)<br/>topic: Payment")]
    end

    subgraph Workers["Worker processes (PM2)"]
        WP["worker-payment ×1<br/>BullMQ processor"]
        WA["worker-appointment ×2<br/>BullMQ processor +<br/>Kafka consumer"]
    end

    DB[("SQLite<br/>data/booking.sqlite")]

    FE -- "REST /api/* (proxy)" --> GUARD --> CTRL --> CQRS
    CQRS --> UOW --> DB
    CQRS -- "read" --> DB
    CQRS --> PROD -- "pay / wait / reject jobs" --> REDIS
    REDIS -- "payment queue" --> WP
    REDIS -- "appointment queue" --> WA
    WP -- "update payments" --> DB
    WP -- "publish state (key = appointmentId)" --> KAFKA
    KAFKA -- "group: worker-appointment" --> WA
    WA -- "confirm / cancel appointment" --> DB
```

Plain-text version:

```
 Browser ──▶ booking-fe (Vite, :3001) ──/api/*──▶ booking-api (NestJS, :3000)
                                                   │  TenantGuard → Controller → CQRS handler
                                                   │       │                       │
                                                   │   UnitOfWork ──▶ SQLite ◀──────┘ (reads)
                                                   │
                                                   └── BullMQ producer ──▶ Redis
                                                                            │
                               ┌────────────────────────────────────────────┘
                               ▼
                       worker-payment ──writes──▶ SQLite (payments)
                               │
                               └── Kafka topic "Payment" ──▶ worker-appointment (consumer group)
                                                                 └──writes──▶ SQLite (appointments)
```

---

## 2. Components

| Component | Location | Role |
|-----------|----------|------|
| **Frontend** | `fe/` | React SPA. Pages for setup (dealerships, service types, bays, technicians, customers, vehicles), booking with a day calendar, the appointment list and payment. Its API client is typed from the backend's OpenAPI spec. It polls the payment status every 5 s. |
| **booking-api** | `src/main.ts`, `src/app.module.ts` | NestJS HTTP API. Validates input (`ValidationPipe`), applies tenancy, sends requests to CQRS handlers and serves Swagger at `/docs`. It never processes background work itself; it only queues jobs. |
| **Tenancy layer** | `src/shared/tenancy/` | `TenantGuard` resolves the `x-tenant-id` header to a tenant (id and timezone) and rejects missing or unknown ids. `@CurrentTenant()` passes it to handlers. |
| **Domain modules** | `src/shared/modules/<name>/` | One NestJS module per aggregate: tenant, dealership, service-type, service-bay, technician (with qualifications), customer, vehicle, appointment, payment. Each has an entity, a controller, DTOs, and `cqrs/commands` and `cqrs/queries`, with one command or query per file. |
| **Availability queries** | `appointment/cqrs/queries/` | `find-free-service-bays`, `find-free-qualified-technicians`, `check-availability` and `get-day-schedule`. They are combined from smaller queries and check overlap on `[start, start + duration)`, so back-to-back bookings are allowed. |
| **Persistence** | `src/shared/database/` | TypeORM on SQLite (`better-sqlite3`). `TenantScopedEntity` adds `tenantId`, timestamps and a soft delete to every entity. `findInTenantOrFail` keeps lookups inside the tenant. `UnitOfWork` runs write transactions one at a time. The schema is managed only by migrations. |
| **Queue layer** | `src/shared/queue/`, `src/worker/*/*.producer.ts` | A shared BullMQ connection to Redis. Producers add jobs that hold only `{ tenantId, appointmentId }`, with deterministic job ids for deduplication, 3 attempts and exponential backoff. |
| **worker-payment** | `src/worker/payment/`, `src/worker/main/payment.main.ts` | Runs `pay`, `wait` and `reject` jobs. `pay` simulates a gateway: it waits 3 s and succeeds at random 50% of the time. Each write is one guarded `UPDATE`. It then publishes the payment's state to Kafka. |
| **worker-appointment** | `src/worker/appointment/`, `src/worker/main/appointment.main.ts` | Consumes the Kafka `Payment` topic in the consumer group `worker-appointment`. It moves `PENDING_PAYMENT` appointments to `CONFIRMED` (on success) or `CANCELLED` (on reject). It also hosts the `appointment` BullMQ queue for future tasks such as reminders. |
| **Redis** | `docker-compose.yml` | Stores the BullMQ queues, with AOF persistence. Published on host port 6380. |
| **Kafka** | `docker-compose.yml` | A single-node KRaft broker. Carries payment events between the workers. Published on host port 9094. |
| **PM2** | `ecosystem.config.js` | Supervises `booking-api` ×1, `booking-fe` ×1, `worker-appointment` ×2 and `worker-payment` ×1. Restarts crashed processes. |
| **Seed and scripts** | `src/seed/`, `src/scripts/` | Create the DB, run migrations, and seed three tenants in different timezones through the real `CreateAppointmentCommand`. |

### Domain model

```
Tenant (companyName, timezone)
 └─ Dealership
     ├─ ServiceBay
     └─ Technician ──< TechnicianQualification >── ServiceType (durationMinutes)
 └─ Customer ──< Vehicle
 └─ Appointment ── Dealership, Customer, Vehicle, ServiceType, ServiceBay, Technician
     │             startTime, endTime (UTC), status: PENDING_PAYMENT | CONFIRMED | CANCELLED
     └─ Payment (status: pending | failed | success | reject, requestTime)
```

Every row except `Tenant` carries `tenantId`.

---

## 3. Data flow

### 3.1 Request path (every API call)

1. The browser calls `/api/...`. Vite's proxy forwards it to `booking-api :3000`.
2. `TenantGuard` reads `x-tenant-id`, checks it is a UUID, loads the tenant and attaches `{ id, timezone }`
   to the request.
3. `ValidationPipe` turns the body or query into a DTO and rejects unknown fields.
4. The controller sends a **Command** (write) or **Query** (read) on the CQRS bus.
5. Handlers filter every read by `tenantId`. An id from another tenant returns `404`.
6. Times without an offset are read in the tenant's timezone and stored in UTC. Responses add
   `startTimeLocal` and `endTimeLocal`.

### 3.2 Checking availability

`GET /appointments/availability?dealershipId&serviceTypeId&startTime`

- Computes `endTime = startTime + serviceType.durationMinutes`.
- `FindFreeServiceBaysQuery`: bays of the dealership with no `PENDING_PAYMENT` or `CONFIRMED` appointment
  overlapping the window.
- `FindFreeQualifiedTechniciansQuery`: technicians of the dealership who have a qualification for the
  service type and no overlapping appointment.
- Returns both lists. `GetDayScheduleQuery` uses the same rules to build the frontend's day calendar.

### 3.3 Booking an appointment

`POST /appointments` → `CreateAppointmentCommand`, inside a single `UnitOfWork` transaction:

1. Check that the dealership, customer, vehicle and service type exist in the tenant, and that the
   vehicle belongs to the customer.
2. Find a free bay **and** a free qualified technician for the window. If either is missing, return `409`.
3. Insert the `Appointment` as `PENDING_PAYMENT`, holding both resources, and its `Payment` as `pending`.

Because `UnitOfWork` serialises write transactions, and SQLite has a single writer, no other booking can
commit between step 2 and step 3. This is what prevents double-booking.

### 3.4 Payment (asynchronous, event-driven)

```
POST /appointments/:id/payment/pay
   └─ API: payment → pending (guarded), enqueue BullMQ "pay" job, return 202
        └─ worker-payment: wait 3 s → success | failed  (guarded UPDATE)
             └─ publish { tenantId, appointmentId, status, requestTime } to Kafka "Payment"
                (key = appointmentId, so events for one appointment stay in order)
                  └─ worker-appointment (consumer group): only if the appointment is still PENDING_PAYMENT
                       success → CONFIRMED, reject → CANCELLED, failed/pending → no change
Frontend polls GET /appointments/:id/payment every 5 s until the payment is final.
```

- `wait` increments `requestTime`. Reaching 3 sets the payment to `reject`.
- `reject`, and `POST /appointments/:id/cancel`, end the payment and free the slot.
- **Idempotency and safety:**
  - BullMQ deduplicates jobs by id, so a double click charges once.
  - Payment writes are single conditional `UPDATE`s, so `success` and `reject` are final.
  - The consumer only changes appointments still in `PENDING_PAYMENT`, so repeated or late messages do
    nothing.
  - The worker publishes the current state even when a job changed nothing, so a retry after a failed
    publish still delivers it.
  - A failing DB write in the consumer throws, and kafkajs retries the message.
- **Crash recovery:** if `worker-appointment` dies, its Kafka offsets are not committed. After PM2 restarts
  it, it resumes from the last committed offset and confirms the appointment. `05-worker-crash.spec.ts`
  tests this.

---

## 4. Technology choices

| Technology | Used for | Why |
|------------|----------|-----|
| **TypeScript** | Backend and frontend | One language across the stack. The frontend's types are generated from the backend's OpenAPI spec, so a change to the API contract that breaks the frontend fails at compile time. |
| **NestJS 12** | HTTP API and worker bootstrapping | Modules and dependency injection give clear boundaries per aggregate. Guards, pipes and Swagger come built in. The same modules start as an HTTP app or as a worker without HTTP. |
| **@nestjs/cqrs** | Application layer | Separates writes (commands with transactions) from reads (queries). Small queries combine into larger ones (availability → day schedule). One file per command or query keeps changes small and easy to review. |
| **TypeORM + migrations** | ORM | Entity classes with decorators, a query builder for the overlap subqueries, and generated migrations (`synchronize` off), so schema changes are reviewed and versioned. |
| **SQLite (better-sqlite3)** | Database | No setup, one file, fast for a single node, and good enough for the challenge. Its single writer, together with `UnitOfWork`, makes check-then-insert booking atomic without row locks. *Trade-off:* only one API instance. See §6. |
| **BullMQ + Redis** | Background jobs | Reliable jobs with retries, backoff, deduplication by job id, and per-process concurrency. The API answers `202` right away and the work runs out of process. |
| **Kafka (kafkajs, KRaft)** | Payment events | A durable, ordered (per key) log between services. Consumer groups spread the work across processes, and committed offsets allow recovery after a crash. It decouples the payment domain from the appointment domain, as a real payment provider would be. |
| **Luxon** | Time | IANA timezone support per tenant. Times are stored in UTC and shown in local time. |
| **class-validator / class-transformer** | DTO validation | Declarative validation that also drives the Swagger schema. |
| **@nestjs/swagger + openapi-typescript + openapi-fetch** | API contract | One source of truth: the backend DTOs produce OpenAPI, which produces typed frontend calls. |
| **React 19 + Vite + react-router + TanStack Query** | Frontend | A fast dev server with an API proxy, URL-addressable pages, and caching plus polling (`refetchInterval`) for payment status. |
| **PM2** | Process supervision | Runs the API, the frontend and each worker group with its own instance count. Restarts on crash. Installed as a dev dependency, so it also works on Windows. |
| **Docker Compose** | Local infrastructure | Redis and Kafka with health checks, named volumes and non-default ports. The same setup works on Linux, macOS and Windows. |
| **Jest (integration)** | Tests | Runs against real Redis, Kafka and worker processes, because the risky behaviour is between processes: double-booking, the payment chain, crash recovery. |

---

## 5. Observability strategy

### 5.1 What exists today

- **Logging.** The workers use NestJS `Logger` with a context per class (`PaymentProcessor`,
  `PaymentEventConsumer`, `KafkaService`, `Worker:<group>`). Every job and event log line includes the job
  name, the resulting status, `requestTime`, `appointmentId` and `tenantId`. Malformed Kafka messages are
  logged with topic, partition and offset. PM2 collects stdout and stderr per process
  (`npm run pm2:logs`).
- **Health.** Docker health checks for Redis (`redis-cli ping`) and Kafka (`kafka-broker-api-versions`).
  `npm run infra:up` waits until both are healthy. PM2 shows process status, restarts and memory
  (`pm2:status`).
- **Job and event state.** BullMQ keeps completed and failed jobs with their attempt counts and errors in
  Redis. Kafka consumer-group offsets show how far behind `worker-appointment` is.
- **Business state as an audit trail.** `Payment.status` and `requestTime`, `Appointment.status`, and
  `createdAt`, `updatedAt` and `deletedAt` on every row.

### 5.2 Plan for production

| Pillar | Plan |
|--------|------|
| **Structured logs** | Swap the Nest logger for JSON output (e.g. `nestjs-pino`) with fixed fields: `timestamp`, `level`, `service` (api / worker-payment / worker-appointment), `tenantId`, `appointmentId`, `jobId`, `traceId`. Add an HTTP interceptor that logs method, route, status and latency. Ship the logs to Loki or ELK. Never log customer PII (email, phone). |
| **Correlation and tracing** | OpenTelemetry SDK in every process, with auto-instrumentation for HTTP, Express, ioredis and kafkajs. Put the trace context in the BullMQ job data and in the Kafka message headers, so one trace covers *HTTP pay → BullMQ job → worker-payment → Kafka → worker-appointment → DB update*. Export to Jaeger or Tempo. |
| **Metrics** | Prometheus (`/metrics` on the API, and a metrics port per worker): HTTP request rate, errors and latency by route; bookings created and `409` conflicts (a capacity signal) per tenant and dealership; payment outcomes (`success`, `failed`, `reject`) and time from pending to final; BullMQ queue depth, active, failed and retried counts, and job duration; Kafka consumer lag per partition; `UnitOfWork` queue wait time (the SQLite write bottleneck). |
| **Dashboards and alerts** | Grafana. Alert on API 5xx rate, p95 latency, a growing BullMQ failed or waiting count, Kafka consumer lag above a threshold or not falling, frequent PM2 restarts, and appointments stuck in `PENDING_PAYMENT` longer than N minutes. |
| **Health endpoints** | `@nestjs/terminus` `/health` (liveness) and `/ready` (DB, Redis and Kafka reachable), for load balancers and orchestrators. |

---

## 6. Scaling and known limits

- **SQLite means one API instance.** `UnitOfWork` serialises writes only within one process. To scale
  out, move to PostgreSQL and enforce the no-double-booking rule in the database: an exclusion constraint
  on `(serviceBayId, tstzrange(start, end))` and on `(technicianId, …)` for active statuses, or
  `SELECT … FOR UPDATE` on the resources. The CQRS handlers stay the same.
- The workers already scale horizontally: BullMQ concurrency × PM2 instances, and Kafka partitions ×
  consumer-group members.
- Tenancy is enforced in the application layer (shared base entity, guard, helpers). With Postgres,
  row-level security could add a second line of defence.
- No authentication yet. `x-tenant-id` must come from an authenticated identity (e.g. a JWT claim)
  before production.
- The payment gateway is simulated. A real provider would call a webhook that sets the payment status;
  the downstream Kafka flow stays the same.

---

## 7. How GenAI was used in the design phase

The project was designed and built with **Claude Code** (an AI coding agent) over about a dozen short
sessions. I owned the requirements and the architecture decisions. The agent proposed designs, wrote
code, ran the commands and revised its work when I reviewed it.

**Fixing the architectural rules first.** Before writing any code, I wrote a `CLAUDE.md` that the agent
reads at the start of every session. It sets the stack (NestJS, TypeScript, SQLite), requires a
`tenantId` on every entity, puts CQRS under `shared/modules/<module>/cqrs` with one command or query per
file, and makes the agent run typecheck when it finishes. These choices are made once, so the agent does
not make them again in each session.

**Turning requirements into a domain model.** I gave the agent the challenge's core requirement (book a
service bay *and* a qualified technician for the whole slot, and store the appointment) plus my own
constraints (tenants with a company name and timezone; `id`, `createdAt`, `updatedAt` and `deletedAt` on
every entity). From these it drafted the entity model and the availability rules. I reviewed and refined
them, for example by allowing back-to-back appointments and making pending-payment appointments hold
their slot.

**Designing infrastructure by specifying its shape.** For the async parts I gave the structure instead of
leaving it open:
- Queues: `*.service.ts` for DB access, `*.producer.ts` to create jobs, `*.process.ts` to run them by
  name, and job payloads of `tenantId + appointmentId` only.
- Payments: the Kafka topic, the message fields, the status machine, the consumer group, the failure rate
  and the frontend polling interval.

The agent filled in the details: guarded `UPDATE`s, deduplicating job ids, keying Kafka messages by
`appointmentId` for ordering, and publishing state even when nothing changed.

**Using the agent to explore trade-offs.** I used it to reason through concurrency. TypeORM's SQLite
driver shares one connection, so nested transactions do not isolate. That led to `UnitOfWork`, which
serialises writes and makes the booking check-then-insert atomic. Its documented limit is the
Postgres + exclusion-constraint path in §6.

**Correcting the AI's design choices.** Much of the design came from pushing back on output that worked
but that I did not want to keep:
- A query that called a service directly became queries composed of smaller queries
  (`find-free-service-bays`, `find-free-qualified-technicians`, `get-day-schedule`).
- A generic SQL-building overlap helper became three explicit, readable subqueries.
- A worker bootstrap driven by an environment variable and a runtime lookup table became hard-coded
  `WorkerGroup` constants with one entry file per group. The workers moved to their own `src/worker/`
  tree, because they run as separate processes.
- A custom test runner became Jest, and a test-only namespace mechanism was removed for a simpler
  change.
- A suggested "stop PM2 by hand before testing" was rejected. The tests now stop and restart the PM2
  workers themselves.

**Validation.** Every diff was reviewed before committing. Typecheck runs on every change. The
integration tests against real Redis, Kafka and workers check the properties the design depends on: no
double-booking, payment → confirmation across processes, and recovery after a worker crash. The design
was also checked by hand through the seeded multi-timezone demo.

**Lessons.** The AI was most useful for turning a clearly specified structure into consistent code fast,
and for working through edge cases such as idempotency, ordering and retries. It was weakest at
choosing the level of abstraction: it tended toward generic or configurable solutions. Writing the
constraints down early and reviewing in small slices kept the architecture in my hands.
