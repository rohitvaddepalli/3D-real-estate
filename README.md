# Aurevia Residences

> **Illustrative project:** Images and plans are fictional.

Interactive 3D architectural sales website for **Aurevia Residences** (*"Live above the ordinary."*), built with **Next.js (App Router, TypeScript, Tailwind CSS)**, **Three.js / React Three Fiber**, and a **Bun + Elysia** SMTP backend.

## Architecture

```text
Browser ──> Next.js (apps/web)
   │
   └─ POST /api/bookings ──> Elysia + Bun (apps/api) ──SMTP 465──> Gmail
```

### Routes (`apps/web`)
- `/` — Full-screen 3D hero (Towers A & B, landscaped podium, pool, instanced trees, adaptive lite mobile mode, lighting switch) + `#about`
- `/explore?tower=A&level=10` — Interactive floor picker (URL-synced tower/level, per-level 3D hit boxes, emissive highlight)
- `/floor/[tower]/[level]` — 3D residence corridor (scroll to elevate into aerial cutaway view, click any door to fly into the residence) + 2D floor plate toggle and `UnitCard`
- `/apartment/[id]` — 3D cutaway residence built from the unit's floor plan with room labels, natural outdoor atmosphere, `50 × 43` SVG/3D floor plan toggle, room dimensions, 360° tour link, and booking / waitlist CTA
- `/room` — Dedicated interactive 3D living room scene with fireplace, floor lamp, lighting presets, and camera views
- `/tour/[id]?room=living` — Full-screen 360° equirectangular panorama viewer (`Living + Kitchen` and `Master Bedroom`)
- `/contact?unit=A-1001` — Private viewing booking form with IST date validation, honeypot, and SMTP delivery

### API (`apps/api`)
- `GET /health` → `200 { "ok": true }`
- `POST /api/bookings` → `200 { "ok": true }`, `422` validation/honeypot, `429` rate limit (5 per 10 min per IP), `502` SMTP failure
- `src/index.ts` exports `export default app` for Vercel Functions (`vercel.json` with `bunVersion: "1.x"`); `src/dev.ts` runs `app.listen(3001)` locally.

## Local Setup

### 1. Backend (`apps/api`)
```bash
cd apps/api
bun install
cp .env.example .env
# Set SMTP_USER, SMTP_PASS (16-char Gmail App Password), MAIL_TO, ALLOWED_ORIGIN
bun run dev
```

### 2. Frontend (`apps/web`)
```bash
cd apps/web
npm install
cp .env.example .env.local
npm run dev
```

### 3. Quality Scripts (repo root)
```bash
npm run typecheck   # Type-checks both apps/web and apps/api
npm run lint        # Runs ESLint on apps/web
npm run test        # Runs Bun API tests
npm run build       # Builds apps/web for production
```

## Environment Variables

| App | Variable | Description |
| --- | --- | --- |
| `apps/api` | `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE` | SMTP server (`smtp.gmail.com`, `465`, `true`) |
| `apps/api` | `SMTP_USER`, `SMTP_PASS` | Gmail address and 16-character App Password |
| `apps/api` | `MAIL_TO` | Sales team destination inbox |
| `apps/api` | `ALLOWED_ORIGIN` | Comma-separated allowed frontend origin(s) for CORS |
| `apps/web` | `NEXT_PUBLIC_API_URL` | Base URL of the Elysia API (`http://localhost:3001` locally, no trailing slash) |

## Deployment (Vercel)

Deploy `apps/api` and `apps/web` as two separate Vercel projects from the same repository so `/api/bookings` routes to the Bun + Elysia service:

1. **Deploy the API (`apps/api`)**
   - Create a Vercel project with **Root Directory** set to `apps/api`.
   - `apps/api/vercel.json` configures `bunVersion: "1.x"` and `apps/api/src/index.ts` exports the Elysia app for `/health` and `/api/bookings`.
   - Set **Environment Variables** in Vercel: `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_TO`, and `ALLOWED_ORIGIN` (temporarily `*` or your planned frontend URL, then update to the exact `https://<web-domain>.vercel.app` origin).
2. **Deploy the Frontend (`apps/web`)**
   - Create a second Vercel project with **Root Directory** set to `apps/web` (Framework Preset: **Next.js**).
   - Set `NEXT_PUBLIC_API_URL` to the deployed `apps/api` URL (for example `https://aurevia-api.vercel.app`, with no trailing slash).
3. **Post-Deploy Verification**
   - Confirm `GET https://<api-domain>/health` returns `200 { "ok": true }`.
   - Confirm `ALLOWED_ORIGIN` on `apps/api` matches the live `apps/web` origin.
   - Submit one real booking on `/contact` and verify both the sales inbox (`MAIL_TO`) and visitor confirmation emails arrive.

## Asset Register & Licensing

| Asset | Source | Licence | Path |
| --- | --- | --- | --- |
| 3D Towers & Site | Procedural Three.js / R3F geometry | Original project code | `apps/web/src/components/three/Scene.tsx`, `Tower.tsx`, `Site.tsx` |
| 3D Corridor, Residence & Room | Procedural Three.js / R3F geometry & canvas textures | Original project code | `apps/web/src/components/three/FloorCorridor3D.tsx`, `Apartment3DScene.tsx`, `RoomScene3D.tsx` |
| Floor Plans (SVG & 3D renders) | Procedural `50 × 43` SVG layouts & architectural renders | Original project code | `apps/web/src/lib/plans.ts`, `apps/web/public/images/plan-*.jpg`, `suite-dollhouse.jpg` |
| 360° Panoramas | 2:1 equirectangular interior renders | CC0 / Project asset | `apps/web/public/pano/living.jpg`, `bedroom.jpg`, `apps/web/public/panoramas/` |
| Static WebGL Fallback | Compressed WebP & SVG architectural illustration | Original project code | `apps/web/public/images/hero-fallback.webp`, `hero-fallback.svg` |
| Typography | Google Fonts (`Plus Jakarta Sans`, `Instrument Serif`, `JetBrains Mono`) | SIL OFL 1.1 | `apps/web/src/app/layout.tsx` |
