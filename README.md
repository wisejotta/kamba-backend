# KAMBA Backend

Backend for the KAMBA services platform.

## Stack
- Node.js
- TypeScript
- Express
- PostgreSQL
- Prisma

## Features
- Email + password auth
- Phone OTP auth
- JWT access & refresh tokens
- Role-based access

## Run
1. Copy `.env.example` → `.env`
2. `npm install`
3. `npx prisma migrate dev`
4. `npm run dev`

## Checks
- `npm run build`
- `npx prisma validate`
- `./scripts/e2e-http-smoke.sh`
