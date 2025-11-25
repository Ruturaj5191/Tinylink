# TinyLink - Minimal Scaffold (Node + Express)

This is a minimal scaffold for the TinyLink take-home assignment. It implements the required API endpoints and a simple frontend.

## Requirements
- Node.js (16+)
- Postgres database (Neon, ElephantSQL, etc.)

## Setup
1. Copy `.env.example` to `.env` and set `DATABASE_URL`.
2. Run migrations:
   ```
   psql $DATABASE_URL -f migrations/init.sql
   ```
3. Install dependencies:
   ```
   npm install
   ```
4. Run server:
   ```
   npm run dev
   ```
5. Open http://localhost:3000/

## Endpoints (must match autograder)
- `GET /healthz` → 200 JSON
- `POST /api/links` → create link (409 if exists)
- `GET /api/links` → list all links
- `GET /api/links/:code` → get single link
- `DELETE /api/links/:code` → delete link
- `GET /:code` → redirect (302) or 404

## Notes
- The scaffold uses `pg` and expects `DATABASE_URL` env var.
- This is a starting point: feel free to improve UI, add tests, and deploy to Vercel/Render.
