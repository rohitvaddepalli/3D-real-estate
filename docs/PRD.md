# PRD: Aurevia Residences

Interactive 3D sales website for a fictional pre-construction luxury project.
Tagline: **"Live above the ordinary."**
Facts about platforms were checked on 8 December 2026. Re-check before deploying.

## 1. Goal
A buyer can go from first view to a booked viewing: explore the towers, pick a floor, inspect an apartment, tour rooms in 360°, and send an enquiry that arrives by email.

**Success criteria**
- All 8 items on the brief's self-check pass on the **live** URLs.
- A first-time visitor reaches an apartment plan in 4 clicks or fewer.
- A form submission reaches the sales inbox.
- No secrets in the repository or its Git history.

## 2. Users
| User | Need |
|---|---|
| Home buyer (mobile or laptop) | See the building, compare units, book a visit |
| Sales team | Receive complete leads and reply directly |
| Evaluator | Verify features, code quality and the README quickly |

## 3. Scope
**In:** requirements F1–F6 below, then nice-to-haves.
**Out:** database, login, payments, CMS, live inventory, multiple languages.

## 4. Product data (single source of truth)
- 2 towers (A, B), Levels 1–20, 4 apartments per level.
- Unit ID format: `A-1001` (tower, level, position).

| Pos | Type | Area (sq ft) | Bed | Bath | Balcony |
|---|---|---|---|---|---|
| 01 | 3 Bed Corner | 2150 | 3 | 3 | 2 |
| 02 | 2 Bed Classic | 1380 | 2 | 2 | 1 |
| 03 | 2 Bed Study | 1520 | 2 | 2 | 1 |
| 04 | 3 Bed Corner | 2150 | 3 | 3 | 2 |

Status is `available`, `reserved` or `sold`, derived deterministically from the unit ID so it never changes on reload.

## 5. Functional requirements

### F1. 3D hero (`/`)
- Full-screen scene: two towers, ground, pool, trees, roads, sky.
- Drag to orbit; zoom limited; camera cannot go below ground.
- Project name, tagline, menu (About, Contact), **Book a viewing** button.
- **Accept:** rotates with mouse and touch; text stays readable.

### F2. Floor picker (`/explore`)
- Tower toggle and level list at the side (bottom sheet on mobile).
- Hovering a level on the model or list highlights it; click selects.
- Selected floor glows; label shows "Level 10" and **View floor plan**.
- **Accept:** list and model always show the same selection; keyboard usable.

### F3. Floor view (`/floor/[tower]/[level]`)
- Top-down view of 4 apartments, core and corridor, colour-coded by status (plus a text label, not colour alone).
- Hover or tap shows a card: type, area, bedrooms, bathrooms, balconies, availability.
- **Accept:** tap works on phones; card never leaves the screen.

### F4. Apartment plan (`/apartment/[id]`)
- SVG floor plan with room names and dimensions, key numbers, status.
- Buttons: **360° tour**, **Book a viewing** (pre-fills unit ID).
- **Accept:** all 3 unit types have a plan; sold units show "Join waitlist".

### F5. 360° tour (`/tour/[id]`)
- Tabs: **Living + Kitchen**, **Master Bedroom**.
- Drag to look around; no panning; loading indicator per room.
- **Accept:** both rooms work on touch; switching tabs does not reload the page.

### F6. Contact / Book a viewing (`/contact`)
| Field | Rule |
|---|---|
| name | required, 2–80 chars |
| email | required, valid, max 120 |
| phone | required, 7–20 chars, digits, spaces, `+ - ( )` |
| preferredDate | required, today or later (IST) |
| message | optional, max 1000 |
| unitId | optional, pre-filled |
| company | hidden honeypot, must be empty |

- States: idle, sending, success, error. Input is kept on error.
- Success is shown **only** after the SMTP server accepts the mail.

## 6. API
`GET /health` → `200 { "ok": true }`

`POST /api/bookings`
| Result | Response |
|---|---|
| Sent | `200 { "ok": true }` |
| Invalid input | `422` |
| Too many requests | `429` |
| SMTP failure | `502 { "ok": false, "message": "..." }` (no internal details) |

## 7. Non-functional requirements
- **Performance (targets):** about 50+ FPS on a normal laptop; under 100 draw calls in the hero; DPR capped at 1.5; first load assets under 5 MB.
- **Responsive:** 360 px to 1920 px.
- **Accessibility:** keyboard access, visible focus, labelled inputs, reduced-motion support, HTML list alternative to 3D picking.
- **Fallback:** if WebGL is unavailable, show a poster image and the HTML floor list.
- **Security:** server-side validation, HTML escaping, CORS allow-list, honeypot, rate limit, secrets only in environment variables.

## 8. Architecture
```
Browser ──> Next.js (Vercel project 1)
   │
   └─ POST /api/bookings ──> Elysia + Bun (Vercel project 2) ──SMTP 465──> Gmail
```

## 9. Hosting decision (important)
| Host | SMTP status found | Use? |
|---|---|---|
| Vercel Functions | Port 25 blocked; 465 and 587 open (Vercel KB, documented for Node.js runtime) | **Primary** |
| Render free | 25, 465, 587 blocked | No |
| Render paid | 465 and 587 allowed | Fallback |
| Railway Free/Trial/Hobby | SMTP disabled; Pro and above only | No, unless on Pro |

## 10. Risks
| Risk | Mitigation |
|---|---|
| Bun runtime on Vercel is public beta, and Vercel's SMTP guide names Node.js | Deploy an email smoke test **first**; fallback is a paid Render service |
| Serverless pauses after response | `await` the send before responding |
| In-memory rate limit resets across instances | Accept as best-effort; note in README |
| Gmail app password revoked on password change | Create a new one and update env var |
| Heavy 3D on phones | Procedural geometry, instancing, compressed panoramas |

## 11. Milestones
| # | Deliverable |
|---|---|
| 0 | Repo, both apps deployed, **real test email from production** |
| 1 | Data model and hero |
| 2 | Floor picker |
| 3 | Floor view and apartment plan |
| 4 | 360° tour |
| 5 | Booking form end to end |
| 6 | Lighting switch, camera moves, loader, mobile, confirmation email |
| 7 | README, QA, video |

## 12. Hand-in checklist
- [ ] Public GitHub repo with README (setup, env vars, deployment, assets)
- [ ] Live site link; form tested from a phone on mobile data
- [ ] No secrets in `git log -p`
- [ ] Optional 5–10 minute video
