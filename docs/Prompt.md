# Build Prompts: Aurevia Residences

**How to use:** put `PRD.md` and `design.md` in the repo root. Send the Master Prompt once, then one phase at a time. Test and commit after each phase.

---

## Master Prompt

```
You are a senior full-stack engineer and Three.js developer. Build "Aurevia Residences"
exactly as described in PRD.md and design.md. Read both fully before writing code.

Stack (required): Next.js App Router + TypeScript + Tailwind in /web, with
React Three Fiber and drei. Bun + Elysia in /api. Email via nodemailer over SMTP
with an app password.

Rules:
1. Work one phase at a time. Stop after each phase and wait for me.
2. Before installing, check current stable versions and official docs. Do not guess APIs.
3. No secrets in code, logs or Git. Only .env.example with placeholders.
4. Strict TypeScript, no `any`, small components, one data source in web/lib.
5. R3F code only in client components. Load canvases with next/dynamic ssr:false
   from inside a client component.
6. Do not add features, databases or libraries outside the documents without asking.
7. After each phase give me: files changed, how to run, how to test,
   and a plain explanation of the key decisions (I must explain this code myself).
8. Run type-check and build. Report real results; say so if you could not run something.
```

---

## Phase 0: Prove email and deployment first

```
Create the monorepo layout from design.md section 4 and a .gitignore.
In /api create an Elysia app with GET /health and a temporary POST /api/test-email
protected by a TEST_TOKEN header. src/index.ts must `export default app`;
src/dev.ts calls listen(3001) for local use. Add vercel.json with bunVersion "1.x".
nodemailer: host smtp.gmail.com, port 465, secure true, 10 s timeouts,
and await the send before returning.
Give me exact steps to deploy /api to Vercel (Root Directory = api) and set env vars.
```
**Pass when:** a real email arrives from the **production** URL. If it fails, read the runtime logs before moving on. Then delete the test route.

## Phase 1: Data and hero

```
Create web/lib/units.ts and plans.ts from PRD section 4 and design section 6, with
types and deterministic status. Build "/" with two procedural towers, landscaped
site, instanced trees and floors, CameraControls with the limits in design section 5,
nav, tagline, Book a viewing button, About section and a WebGL fallback.
```
**Pass when:** orbit works with mouse and touch, and `bun run build` succeeds.

## Phase 2: Floor picker

```
Build /explore per PRD F2: tower toggle, level list, per-level invisible hit boxes,
hover and selected highlight, "Level N" label with View floor plan.
State lives in the URL. List and model stay in sync. Bottom sheet on mobile.
```
**Pass when:** Level 10 can be selected from both the list and the model.

## Phase 3: Floor view and apartment plan

```
Build /floor/[tower]/[level] (top-down, 4 units, status colours plus text, unit card on
hover and tap) and /apartment/[id] (SVG plan from data, room labels and dimensions,
facts, 360 tour and booking buttons). Invalid IDs show a 404.
```
**Pass when:** all 3 unit types render, and tap works on a real phone.

## Phase 4: 360° tour

```
Build /tour/[id] using the panorama setup in design section 5. Tabs for Living + Kitchen
and Master Bedroom, loader, preload the second image, dispose unused textures.
Tell me which 2:1 images to download and where to place them.
```
**Pass when:** images are not mirrored, and there is no visible distortion while dragging.

## Phase 5: Booking form and API

```
Implement PRD F6 and section 6, and design section 8. Use Elysia `t` schema validation,
@elysiajs/cors restricted to ALLOWED_ORIGIN, honeypot, rate limit, IST date check,
HTML escaping, strip line breaks from header values, from = SMTP_USER,
replyTo = visitor. Return generic errors. Frontend: all four states, keep input on
error, pre-fill unit from the query string. Add bun tests for validation and escaping,
mocking the mail transport.
```
**Pass when:** the live form delivers mail; bad input gets 422; spam bursts get 429.

## Phase 6: Polish

```
Add, in this order: day/sunset/night switch, smooth camera transitions, loading screen,
mobile controls, reduced motion, performance pass (draw calls, DPR cap 1.5,
lazy loading), visitor confirmation email. Report FPS and bundle observations.
Do not break earlier phases.
```

## Phase 7: README and QA

```
Write README.md: overview, architecture diagram, local setup, env vars, deployment,
how the email works, assets with source and licence, decisions, known limitations.
Then audit the code against the PRD acceptance criteria and list every gap honestly.
Scan the Git history for secrets.
```

---

## Debug prompt

```
Problem: <what happens>. Expected: <what should happen>.
Steps: <steps>. Error or logs: <paste, with secrets removed>.
Find the root cause first, explain it, then make the smallest fix.
```

## Self-review prompt

```
Act as the evaluator. Score the project on: 3D experience, frontend quality and
responsiveness, backend and email, deployment, code and README, product polish.
Give evidence for each score and the 5 highest-value fixes.
```

## Video outline (5–10 min)
1. Live demo of the buyer journey (3 min)
2. Architecture and folder structure (2 min)
3. Email flow and security (2 min)
4. Decisions, trade-offs and limitations (1–2 min)
