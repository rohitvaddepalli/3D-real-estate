# Architecture — Aurelia Residences

## System Overview

Aurelia Residences is structured as a decoupled monorepo with two independent deployable applications:

1. **Frontend (`apps/web`)**: Next.js App Router + TypeScript + Tailwind CSS + React Three Fiber / Three.js.
   - Single-page progressive-disclosure experience (`/`) with anchored sections (`#hero`, `#about`, `#residences`, `#floor-plan`, `#apartment-detail`, `#tour`, `#contact`) and a dedicated `/privacy` route.
   - Central typed data module (`src/data/project.ts` + `src/types/project.ts`) drives the 3D towers, floor picker, floor plate, apartment SVG plans, 360° room tours, and viewing enquiry context.
   - WebGL scenes (`BuildingCanvas`, `RoomTourSection`) are wrapped in `WebGLErrorBoundary` and check WebGL availability before mounting, providing static fallbacks when unavailable.

2. **Backend (`apps/api`)**: Bun + Elysia + Nodemailer.
   - `GET /health` returns `{ "status": "ok" }`.
   - `POST /api/viewing-enquiries` enforces Content-Type, body size (16 KB), IP rate limiting, honeypot rejection, and strict payload validation before sending a sales notification email via SMTP (with `replyTo` set to the visitor's email) and an optional visitor confirmation email.

## Request Flow (`POST /api/viewing-enquiries`)

1. Visitor completes the viewing form on `apps/web` (`ContactSection.tsx`). Selected tower, level, unit ID, and apartment type are attached automatically.
2. Frontend validates fields for immediate UX feedback and sends JSON over HTTPS to `${NEXT_PUBLIC_API_BASE_URL}/api/viewing-enquiries`.
3. Elysia checks CORS allowlist (`FRONTEND_ORIGIN`), Content-Type, payload size, and IP rate limit (`IpRateLimiter`).
4. `validateEnquiryPayload` rejects honeypot submissions and invalid/past-date inputs with HTTP `400`.
5. `MailerService` sends the sales email via SMTP with a 10-second timeout. Success (`201`) is returned only after SMTP resolves; failures return HTTP `502`/`503` with safe generic messages and structured server logs (no secrets or message bodies).
