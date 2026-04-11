# Backend Setup Completion Plan

This document captures what remains to fully complete setup and what can/cannot be executed from this CI/container environment.

## 1) Required to finish production-ready setup

1. **Provision PostgreSQL and configure secrets**
   - Set a real `DATABASE_URL`.
   - Set `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` to strong random values.
   - Set OTP behavior for production (`OTP_DEV_MODE=false`) and integrate SMS provider.

2. **Create and apply database schema state**
   - Generate initial Prisma migration: `npx prisma migrate dev --name init`.
   - Commit generated `prisma/migrations/*`.
   - In deploy environments run: `npx prisma migrate deploy`.

3. **Run backend as a managed service**
   - Build: `npm run build`.
   - Start: `npm run start` behind a process manager (systemd/PM2/container orchestrator).
   - Ensure reverse proxy (Nginx/Caddy) + HTTPS configured.

4. **Connect frontend to backend endpoints**
   - Point frontend API base URL to backend.
   - Verify each auth flow in browser/app:
     - email register/login
     - OTP request/verify
     - refresh token
     - protected `/api/auth/me`

5. **Observability and reliability hardening**
   - Add centralized error middleware and structured logging.
   - Add rate-limiting for auth endpoints.
   - Add monitoring checks for `/api/health` and `/api/health/db`.

## 2) What can be done agentically from this environment

The agent can:
- Edit code and configuration in this repository.
- Build and type-check the backend (`npm run build`).
- Validate Prisma schema syntax (`npx prisma validate`) with a placeholder `DATABASE_URL`.
- Start the service locally and verify HTTP behavior for reachable endpoints.
- Add new scripts/tests/docs and wire CI-friendly checks.

## 3) What cannot be fully completed from this environment

Current constraints in this container prevent end-to-end completion of deployment:
- **No local PostgreSQL server** available by default.
- **No Docker/Compose** available to spin up ephemeral DB services.
- **No frontend runtime in this repo** to verify full website UX connections.
- **Restricted package/network policies** may block downloading additional tooling.

Because of these constraints, true production E2E validation (frontend + backend + live DB + external integrations) must be executed in your target server/staging environment.

## 4) Practical handoff checklist for your server/staging

1. Copy `.env.example` to `.env` and set real values.
2. Confirm DB connectivity with:
   - `curl /api/health`
   - `curl /api/health/db`
3. Apply migrations:
   - `npx prisma migrate deploy`
4. Execute manual auth smoke test sequence:
   - `POST /api/auth/register-email`
   - `POST /api/auth/login-email`
   - `POST /api/auth/refresh`
   - `GET /api/auth/me` with Bearer token
   - `POST /api/auth/otp/request`
   - `POST /api/auth/otp/verify`
5. Verify frontend login/registration screens hit the same backend base URL.
6. Enable HTTPS + CORS policy appropriate for frontend origin(s).

## 5) Optional next agent tasks I can do immediately

- Add a repeatable `scripts/e2e-http-smoke.sh` to automate endpoint checks.
- Add a `.env.production.example` with stricter defaults.
- Add GitHub Actions CI for build + Prisma validate.
- Add request logging and centralized error response middleware.
