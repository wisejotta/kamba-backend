# KAMBA Backend: What Is Still Missing + Detailed Development Plan

## A) What is still missing

## 1) Data and database lifecycle
- No committed Prisma migrations exist yet (`prisma/migrations/` missing), so environments cannot be deterministically bootstrapped.
- No seed workflow exists for baseline data (admin user, test service categories, etc.).
- No backup/restore and migration rollback runbook is documented.

## 2) Authentication and session security hardening
- Refresh token rotation + explicit revocation endpoints are not implemented.
- Login/OTP endpoints do not currently include rate limiting / brute-force protections.
- No account lockout and suspicious-login telemetry.
- OTP provider integration remains TODO (currently dev-mode return path is used).

## 3) API quality and reliability
- Validation exists, but there is no unified response envelope/versioning contract across endpoints.
- No OpenAPI/Swagger spec for contract validation and frontend sync.
- No pagination/filter conventions for future list endpoints.
- No idempotency-key strategy for retried writes.

## 4) Testing coverage gaps
- No unit tests for utils/middleware.
- No integration tests with real PostgreSQL + Prisma.
- No contract tests against frontend API expectations.
- CI currently runs smoke tests, but not full DB-backed auth E2E.

## 5) Operational readiness
- No structured logging standard (request IDs, correlation IDs, log levels).
- No metrics/tracing (latency, DB error rate, auth failures, OTP throughput).
- No alerting rules for health and database degradation.
- No deployment runbook with SLOs/SLIs and incident actions.

## 6) Product/domain completeness
- Provider onboarding/verification lifecycle incomplete.
- Booking flow states exist in schema but no booking API implementation yet.
- Authorization policy matrix (CLIENT/PROVIDER/ADMIN) not fully enforced across resources.

## B) Detailed development plan

## Phase 1 — Stabilize foundations (1 week)
Goal: production-safe baseline with deterministic environment setup.

1. **Database lifecycle**
   - Generate and commit initial migration (`migrate dev --name init`).
   - Add `npm run db:deploy` and `npm run db:seed` scripts.
   - Deliver rollback + restore runbook.

2. **Config + secrets**
   - Add strict env validation on boot (fail-fast missing secrets).
   - Provide `.env.production.example` with non-dev defaults.

3. **Observability baseline**
   - Add request IDs and JSON logs.
   - Add health monitoring docs for `/api/health` and `/api/health/db`.

Definition of done:
- Fresh environment can deploy, migrate, start, and pass smoke checks with one documented flow.

## Phase 2 — Auth hardening (1–2 weeks)
Goal: secure and abuse-resistant authentication.

1. **Refresh/session hardening**
   - Implement refresh token rotation and session revocation endpoint.
   - Revoke old refresh on use, maintain session lineage.

2. **Abuse prevention**
   - Add rate limiting and failed-attempt throttling on auth/otp endpoints.
   - Add lockout windows + audit events.

3. **OTP productionization**
   - Integrate SMS provider abstraction + adapter implementation.
   - Add provider failure handling/retries and delivery telemetry.

Definition of done:
- Security tests confirm token replay protection, lockout behavior, and OTP provider failover handling.

## Phase 3 — API contract and test depth (1–2 weeks)
Goal: reliable contracts and confidence in changes.

1. **API contract**
   - Introduce OpenAPI spec for auth and health endpoints.
   - Standardize response envelope + error codes.

2. **Automated tests**
   - Unit tests: crypto/jwt helpers, middleware.
   - Integration tests: Prisma + real Postgres (test DB).
   - E2E tests: auth happy path and failures.

3. **CI expansion**
   - Run test matrix (`build`, unit, integration).
   - Add coverage threshold gates.

Definition of done:
- PRs blocked unless contract/tests pass with target coverage and integration suite green.

## Phase 4 — Domain features (2+ weeks)
Goal: complete key product flows.

1. **Provider module**
   - APIs for onboarding, verification status transitions, admin review.

2. **Service catalog**
   - CRUD APIs with authz checks and validation.

3. **Booking lifecycle**
   - Request/accept/in-progress/completed/cancel APIs.
   - Concurrency guards and status transition rules.

Definition of done:
- End-to-end user journeys (client request to provider completion) validated in staging.

## Phase 5 — Production readiness and launch (ongoing)
Goal: reliable operations and safe rollout.

1. **Security/compliance**
   - Security headers review, secret rotation policy, dependency auditing.

2. **SRE practices**
   - Dashboards + alerts, on-call runbook, error budget policy.

3. **Release strategy**
   - Blue/green or canary deploy playbook.
   - Post-deploy automated health + synthetic checks.

Definition of done:
- Launch checklist signed off by engineering + operations with rollback drill completed.

## C) Agentic vs environment constraints (practical)

Agent can do now:
- Implement all code/config/docs/CI changes in this repository.
- Add test scaffolding and automation scripts.
- Improve middleware, route contracts, and observability hooks.

Needs external environment/resources:
- Real PostgreSQL provisioning and data persistence validation.
- Full website E2E verification with deployed frontend.
- SMS/OTP provider credentials and live delivery validation.
- Production deployment + TLS/proxy/infrastructure actions.
