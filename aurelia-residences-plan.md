# The Aurelia Residences — 8-Point Delivery Plan

## Goal
Ship and deploy **The Aurelia Residences** (`apps/web` Next.js + R3F, `apps/api` Bun + Elysia) satisfying all 8 hand-in checklist items.

## Tasks
- [x] Task 1 (Setup): Scaffold monorepo (`apps/web` with Next.js, Tailwind, `@react-three/fiber`, `@react-three/drei`, `three`; `apps/api` with Bun, `elysia`, `@elysiajs/cors`, `nodemailer`), `.gitignore`, and `.env.example` → Verify: `apps/web` builds and `bun --version` succeeds.
- [x] Task 2 (Item 1 — 3D Building Scene): Build `BuildingScene.tsx` in R3F with twin bronze-and-glass towers on a landscaped waterfront podium, orbit controls, Day/Sunset/Night lighting switch, and `HeroOverlay.tsx` (brand, tagline, About/Contact nav, Book a viewing CTA) → Verify: Rotating/zooming 3D scene renders cleanly in browser.
- [x] Task 3 (Item 2 — Floor Picker): Create `residences.ts` (12 levels, 4 units/level) and `FloorPicker.tsx` synced with 3D floor hover/click so the chosen level lights up on the 3D model with its label and `View floor plan` button → Verify: Selecting any level illuminates that floor in 3D.
- [x] Task 4 (Item 3 — Floor View): Build `FloorViewModal.tsx` with an interactive top-down architectural floorplate where hovering/tapping any unit displays its card (type, area, beds, baths, balconies, availability) → Verify: Hover/tap on each unit shows its live detail card.
- [x] Task 5 (Item 4 — Apartment Floor Plan): Build `ApartmentPlanModal.tsx` with a detailed SVG blueprint, room labels, key specs, and `Book a viewing` CTA → Verify: Clicking a unit opens its labeled floor plan and specs.
- [x] Task 6 (Item 5 — 360° Room Tour): Add equirectangular panoramas to `apps/web/public/panoramas/` and build `RoomTourModal.tsx` (R3F inverted sphere + `OrbitControls`) with tabs for `Living + Kitchen`, `Master Bedroom`, and `Penthouse Terrace` → Verify: Dragging rotates 360° and switching tabs changes rooms.
- [x] Task 7 (Item 6 — Book a Viewing + SMTP): Build `apps/api/src/index.ts` (`GET /health`, `POST /api/contact` via Gmail SMTP App Password + `nodemailer`) and `ContactModal.tsx` + `AboutModal.tsx` → Verify: Submitting the form sends a real email and shows confirmation.
- [x] Task 8 (Item 7 — Repo Hygiene & README): Audit repo for zero committed secrets (`.gitignore` covers `.env*`), write root `README.md` with setup, env vars, deployment steps, and 3D/360° asset credits → Verify: `git status` shows no `.env` files and `README.md` covers all 4 sections.
- [ ] Task 9 (Item 8 — Deploy & Verify Live): Deploy `apps/api` (Render/Railway) and `apps/web` (Vercel) with `NEXT_PUBLIC_API_URL` and SMTP env vars, then test all 8 items on the live URL → Verify: Live site loads 3D scene, floor/plan/360° flows, and sends a real email.

## Done When (8/8 Checklist)
- [ ] 1. 3D building scene you can rotate (Next.js + Three.js / React Three Fiber)
- [ ] 2. Floor picker that lights up the chosen level
- [ ] 3. Floor view with apartment cards on hover or tap
- [ ] 4. Apartment floor plan with its key details
- [ ] 5. 360° tour of at least two rooms
- [ ] 6. Book a viewing form sends a real email (Bun + Elysia, SMTP app password)
- [ ] 7. No secrets in the repo; README with setup, env vars, deployment and assets
- [ ] 8. Deployed and working, including the form
