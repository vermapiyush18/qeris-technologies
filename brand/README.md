# QERIS Technologies — Brand Guidelines

The QERIS identity is built on one idea: **architected intelligence**. A single
machined form carries the whole system — a metallic ring, an angled aperture and
a tapered blade that crosses the ring and resolves from brass through verdigris
and steel. It is designed to stay legible from a 16 px favicon to a
large-format mark.

## Logo variants

| File | Use |
| --- | --- |
| `qeris-logo-primary.svg` | Primary lockup on bone, ivory or other light surfaces: metallic monogram + two-line ink wordmark (QERIS / TECHNOLOGIES). |
| `qeris-logo-monochrome.svg` | Single-colour lockup using `currentColor` (defaults to ink `#141714`) for one-colour print, engraving, embossing or surfaces where gradients are unavailable. Set `color` and `--qeris-cut` when placing it on basalt. |
| `qeris-monogram.svg` | Metallic monogram alone — app icon, avatar, loading mark, compact signature. |
| `qeris-monogram-mono.svg` | Monochrome monogram using `currentColor`, with a `--qeris-cut` custom property for the counterform cut (defaults to `#0B0E0D`). |
| `exports/qeris-logo-primary.png` | 996 × 240 transparent PNG export of the primary lockup (2×), for bone/light documents. |
| `exports/qeris-monogram-256.png` | 256 × 256 transparent PNG of the metallic monogram for documents and profiles. |

Web assets live in `apps/web/public/`:

- `favicon.svg` (basalt rounded-square tile, `rx = 13`, with the metallic
  monogram), `icons/favicon-16.png`, `icons/favicon-32.png`,
  `icons/icon-512.png`, `apple-touch-icon.png` (180 × 180, opaque basalt tile)
- `og-image.png` (1200 × 630 bone-folio social card)
- `brand/*` mirrors of the brand SVGs
- Inline `BrandMark`, `BrandDefs` and `BrandLockup` in
  `apps/web/src/components/site/BrandMark.tsx`

## Construction and proportions

- The monogram is drawn on a **64 × 64 grid**. The outer ring spans 50 units;
  the aperture cut sits at the upper right; the tail crosses the ring and runs
  to the lower-right corner at `(61, 61)`.
- The primary lockup uses a **498 × 120 viewBox** (approximately **4.15 : 1**).
  The mark sits on the leading edge, followed by the wordmark. Always scale the
  supplied artwork uniformly; do not redraw, re-track, stretch or re-typeset it.
- In the navigation lockup the mark and wordmark sit on a centred baseline with
  a fixed gap of `0.7rem` at the default 2.35 rem mark size. The secondary line
  uses wide tracking (`0.3em`) so the two lines read as one block.
- The favicon tile uses a 64 × 64 rounded square (`rx = 13`, about 20% radius)
  with the monogram inset at 86% scale.

## Clear space and minimum sizes

- Keep clear space of at least **25% of the monogram height** on every side of
  the lockup or standalone mark. No text, rules, borders or other logos may enter
  that zone.
- Minimum standalone monogram: **16 px** for favicons, **24 px** for interface
  use, **32 px** for print or profile imagery.
- Minimum horizontal lockup: **120 px** wide (mark height about 29 px). Below
  that width use the standalone monogram.
- Do not place the lockup inside an extra container, badge or outline. The only
  approved container is the rounded-square favicon/app-icon tile.

## Colour

The system is permanently light: bone and ivory editorial pages with dark
basalt instrument panels as composition, never a dark theme. Use the ratios as
a guide, not a formula: roughly 65% bone/ivory paper, 20% ink/stone structure,
10% basalt instrument stages and 5% brass, vermilion and verdigris accents.

| Token | Hex | Role |
| --- | --- | --- |
| Bone | `#F2EEE4` | Primary editorial ground. |
| Ivory | `#F8F5EE` | Raised paper and reading surfaces. |
| Bone deep | `#E9E3D6` | Sunken panels, rules and tonal separation. |
| Basalt | `#0B0E0D` | Dark instrument stages, hero, explorer, service scenes, footer and mobile drawer. |
| Basalt raised | `#111514` | Raised panels on basalt. |
| Ink | `#141714` | Primary text and the QERIS wordmark on bone. |
| Ink 2 | `#3F423C` | Secondary text and strong rules. |
| Muted | `#5E5C53` | Metadata and the secondary wordmark line. |
| Brass | `#B08A52` / bright `#DCC191` | Metallic monogram, rules, indices and stage accents. |
| Signal vermilion | `#E4501F` | Primary actions and calibrated signals. Text-safe: `#B23A16` on bone, `#F2885C` on basalt. |
| Verdigris | `#1E6E60` / bright `#82BFB0` | Data, API and automation accents, focus and live states. |
| Steel | `#7E939D` | Technical secondary accent. |

Monogram paint:

- Metal gradient: `#DCC191 → #B08A52 → #8C6A3C → #4F8E82 → #7E939D → #DCC191`
- Brass inlay: `#F1DDB8 → #DCC191 → #8C6A3C`
- Bevel shade: `#3F423C → #141714`
- Counterform cut: `#0B0E0D` (`#F2EEE4` on the monochrome lockup by default,
  overrideable with `--qeris-cut`)

Use the primary lockup on bone or ivory surfaces. The coloured monogram is
legible on both bone and basalt; when only one ink is available use the
monochrome variant and set `color` and `--qeris-cut` to match the surface.
Never introduce unlisted colours, neon glows, drop shadows or outer strokes.

## Typography

- **Instrument Serif** — display and editorial headlines (Regular and Italic).
  Italic serif emphasis carries the key phrase in section and hero headlines.
- **Manrope** — body, interface and controls. Body text sits at comfortable
  reading weight with generous leading.
- **JetBrains Mono** — instrument labels, indices, eyebrows, metadata and
  storyboard phases. Uppercase with `0.13em–0.2em` tracking.
- **Figtree** and **Anybody** remain bundled as legacy base fonts for shared
  fallbacks; do not use them for new brand or public-facing composition.
- All five families are self-hosted and licensed under the SIL Open Font
  License 1.1. Licence texts are in `apps/web/public/fonts/licenses/` and
  summarised in `apps/web/public/fonts/OFL.txt`.

## Wordmark and naming rules

- Name: **QERIS Technologies** (wordmark split as **QERIS** above
  **TECHNOLOGIES**). In running copy write “QERIS Technologies”, not “Qeris”,
  “QERIS TECH” or “Qeris Technologies Inc.” unless a legal entity name is
  explicitly provided.
- Keep the two-line relationship and relative letter spacing intact. Do not
  place the wordmark alone without the monogram except in plain-text references.
- Do not rotate, reflect, outline, colour-shift or animate the logo beyond the
  subtle 4° hover on the navigation mark. Do not separate the Q tail from the
  ring or reuse the ring as decoration.
- Public fallback branding is handled by `apps/web/src/lib/brand.ts`. Company
  data still defaults to `[COMPANY_NAME]` until the owner sets the legal name in
  Admin → Settings; the public interface falls back to QERIS Technologies so
  placeholder text never appears.
