# Design: Aurevia Residences

## 1. Visual direction
Quiet luxury: dusk sky, warm brass light, generous space, thin lines. The building is the hero; UI floats lightly over it.

### Colour tokens
| Token | Hex | Use |
|---|---|---|
| `--ink` | `#0E1116` | Page background |
| `--surface` | `#171C24` | Panels, cards |
| `--ivory` | `#F4EFE6` | Primary text |
| `--muted` | `#A8A294` | Secondary text |
| `--brass` | `#C8A96A` | Accent, buttons, floor glow |
| `--available` | `#6FAF8A` | Available |
| `--reserved` | `#D9A441` | Reserved |
| `--sold` | `#8A6F6F` | Sold |

### Type and spacing
- Headings: Cormorant Garamond. Body: Inter. Load with `next/font`.
- Sizes: hero `clamp(2.5rem, 7vw, 6rem)`, h2 2rem, body 1rem, label 0.75rem uppercase.
- Spacing scale: 4, 8, 12, 16, 24, 32, 48, 64.
- Radius 4 px. Buttons at least 44 px high.
- Primary button: brass fill, ink text. Secondary: 1 px brass outline.

## 2. Screens
**Hero**
```
┌───────────────────────────────────────────────┐
│ AUREVIA           About  Contact  [Book]      │
│                                               │
│              (3D towers, orbit)               │
│ Aurevia Residences                            │
│ Live above the ordinary.      [Explore floors]│
└───────────────────────────────────────────────┘
```
**Explore**
```
┌──────────┬────────────────────────────────────┐
│ [A] [B]  │        tower with Level 10 lit     │
│ 20       │            ┌────────────────┐      │
│ …        │            │ Level 10       │      │
│ ▶10      │            │ View floor plan│      │
│ …1       │            └────────────────┘      │
└──────────┴────────────────────────────────────┘
```
**Floor view:** top-down plate, 4 units around a core, legend, unit card on hover/tap.
**Apartment:** SVG plan (left, 65%), facts and buttons (right).
**Tour:** full-screen panorama, room tabs at the top, back button, "Drag to look around" hint.
**Contact:** form on one side, project details on the other.
**Mobile (< 768 px):** side panels become bottom sheets; menu collapses; cards dock to the bottom.

## 3. Routes
| Route | Content |
|---|---|
| `/` | Hero, About section (`#about`) |
| `/explore?tower=A&level=10` | Floor picker |
| `/floor/[tower]/[level]` | Floor view |
| `/apartment/[id]` | Apartment plan |
| `/tour/[id]?room=living` | 360° tour |
| `/contact?unit=A-1001` | Booking form |

URLs hold the state, so links are shareable and Back works.

## 4. Folder structure
```
aurevia/
├─ web/                      # Next.js (App Router, TypeScript, Tailwind)
│  ├─ app/                   # routes above
│  ├─ components/
│  │  ├─ three/              # Scene, Tower, Site, Lights, CameraRig, FloorPlate, Panorama
│  │  ├─ ui/                 # Button, Nav, UnitCard, BottomSheet, Loader
│  │  └─ plan/               # FloorPlanSVG
│  ├─ lib/                   # units.ts, plans.ts, api.ts, store.ts
│  └─ public/pano/           # living.jpg, bedroom.jpg
├─ api/                      # Bun + Elysia
│  ├─ src/index.ts           # app, export default (Vercel entry)
│  ├─ src/dev.ts             # local only: app.listen(3001)
│  ├─ src/mail.ts
│  ├─ src/env.ts
│  ├─ vercel.json
│  └─ .env.example
├─ .gitignore                # .env*, !.env.example, node_modules, .next
└─ README.md
```

## 5. 3D design
### Scale and building
- 1 unit = 1 metre. Floor height 3.2. 20 levels. Tower footprint 22 × 18. Towers 18 apart.
- Per floor: slab, glass box, balcony ledges. Use `InstancedMesh` for repeated slabs, mullions and trees.
- Picking: one invisible box per level per tower, with `userData = { tower, level }`. Call `e.stopPropagation()` so only the nearest level reacts.
- Highlight: a slightly larger brass box with emissive material and gentle opacity pulse (off for reduced motion).

### Lighting presets (nice-to-have)
| Preset | Sun colour / intensity | Sky | Windows emissive |
|---|---|---|---|
| Day | `#FFFFFF` / 2.2 | `#BFD8F2` | 0 |
| Sunset | `#FF9B5C` / 1.6 | `#E58F6B` | 0.4 |
| Night | `#7F9CFF` / 0.35 | `#0A1022` | 1.2 |

Lerp between presets over about 1 s. No post-processing until performance is confirmed.

### Camera
Use drei `CameraControls`; move with `setLookAt(..., true)`.
| State | Position | Target |
|---|---|---|
| Hero | (70, 45, 90) | (0, 28, 0) |
| Level n | (tower x + 45, y + 8, 50) | (tower x, y, 0), where y = (n − 0.5) × 3.2 |

Limits: `minDistance 35`, `maxDistance 160`, `maxPolarAngle` about 1.5 rad.

### 360° panorama
```tsx
<mesh scale={[-1, 1, 1]}>
  <sphereGeometry args={[50, 64, 40]} />
  <meshBasicMaterial map={texture} side={THREE.BackSide} toneMapped={false} />
</mesh>
```
- `texture.colorSpace = THREE.SRGBColorSpace`.
- Camera at `(0, 0, 0.1)`; OrbitControls with zoom and pan off, `rotateSpeed={-0.35}`.
- Images: 2:1 equirectangular JPG, 4096 × 2048, ideally under 1.5 MB each.

## 6. Floor plan data
3 Bed Corner, 2150 sq ft, drawn on a 50 × 43 ft grid (schematic; rooms add up to 2150).

| Room | x | y | w | h |
|---|---|---|---|---|
| Living Balcony | 0 | 0 | 28 | 8 |
| Master Balcony | 28 | 0 | 22 | 8 |
| Living + Dining | 0 | 8 | 28 | 18 |
| Master Bedroom | 28 | 8 | 14 | 18 |
| Master Bath | 42 | 8 | 8 | 18 |
| Foyer & Passage | 0 | 26 | 50 | 5 |
| Kitchen | 0 | 31 | 12 | 12 |
| Bedroom 2 | 12 | 31 | 13 | 12 |
| Bath 2 | 25 | 31 | 6 | 12 |
| Bedroom 3 | 31 | 31 | 13 | 12 |
| Bath 3 | 44 | 31 | 6 | 12 |

Position 04 mirrors this horizontally. Build the two 2-bed plans the same way, matching their listed areas. Render with SVG `viewBox="0 0 50 43"`.

## 7. State
- URL: tower, level, unit, room.
- Zustand: hovered level/unit, lighting preset.
- Never call React `setState` inside `useFrame`; mutate refs.

## 8. Backend design
**Environment variables**
| Where | Name | Example |
|---|---|---|
| api | `SMTP_HOST` | `smtp.gmail.com` |
| api | `SMTP_PORT` | `465` |
| api | `SMTP_USER` | `you@gmail.com` |
| api | `SMTP_PASS` | Gmail app password |
| api | `MAIL_TO` | sales inbox |
| api | `ALLOWED_ORIGIN` | `https://your-site.vercel.app` |
| web | `NEXT_PUBLIC_API_URL` | `https://your-api.vercel.app` (public, not a secret) |

**Request flow:** CORS → schema validation → honeypot → rate limit (5 per 10 min per IP) → date check → escape → send to sales (`replyTo` = visitor) → try confirmation to visitor → respond.

A failed confirmation email is logged but does not fail the booking.

**Gmail:** turn on 2-Step Verification, then create an app password. Port 465 uses `secure: true`.

**vercel.json**
```json
{ "$schema": "https://openapi.vercel.sh/vercel.json", "bunVersion": "1.x" }
```
On Vercel, export the app (`export default app`); `app.listen` is not supported there.

## 9. Versions
Use Next.js 16 with React 19, which needs `@react-three/fiber` 9+ and `@react-three/drei` 10+. Commit the lockfiles.

## 10. Assets
| Asset | Source | Licence |
|---|---|---|
| Towers and site | Own procedural geometry | Own work |
| 360° rooms | Poly Haven indoor HDRIs (tonemapped JPG) or AI-generated panoramas | Poly Haven is CC0; for AI, record the tool and its terms |
| Fonts | Google Fonts | Record in README |
| Any extra model | Poly Pizza / Sketchfab | Check each model; credit as required |

Add a line on the site: "Illustrative project. Images and plans are fictional."
