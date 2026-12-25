# Design and Copy Direction

Skill guidance: `taste-skill` v2.6.0 (`design-taste-frontend`,
`taste-copywriting`), locked in `skills-lock.json`. The deliverable follows
**QERIS TECHNOLOGIES — PRECISION IN MOTION**, a single permanent visual and
verbal system for the public site and the shared surfaces (forms, auth, admin)
it inherits.

## Visual identity — Precision in Motion

- **Premise:** precision instruments staged like an editorial engineering
  folio. The site alternates warm bone-paper drafting pages with dark basalt
  instrument stages: ivory ground, fine hairline rules, registration marks and
  ticking numerals, tall Instrument Serif display typography, anodised graphite
  panels, brass fittings and vermilion/verdigris calibration accents. No stock
  photography, no repeated glass cards, no generic gradient backgrounds, no
  template sections and no random decorative motion.
- **Implementation:** `apps/web/src/app/precision.css` is imported after
  `qeris.css` and `globals.css` in the root layout and is the single live
  visual authority for all public pages plus admin and auth surfaces.
  `globals.css` remains the base token sheet and shared component layer;
  `qeris.css` is the retained previous (Obsidian Prism) layer.
  `precision.css` defines the Precision in Motion tokens, component overrides
  and responsive rules, and maps legacy token names (`--obsidian`,
  `--charcoal`, `--surface`, `--accent`, etc.) onto the folio palette so every
  shared surface inherits it coherently.
- **One permanent theme:** the site is intentionally light-only. `layout.tsx`
  sets `<html lang="en" data-theme="light">`, `color-scheme: light` and
  `themeColor: "#F2EEE4"`. There is no theme toggle, no dark-mode variant, no
  stored theme preference and no system-preference branch. Dynamic basalt
  surfaces are composition, not a theme.
- **Palette:**
  - Bone `#F2EEE4`, ivory `#F8F5EE`, bone deep `#E9E3D6` — editorial drafting
    ground, raised paper and sunken panels.
  - Basalt `#0B0E0D`, basalt raised `#111514` — hero stage, capability
    explorer (including standalone `/services`), capabilities/process bands,
    company panel, finale/footer, all ten service animation stages and the
    mobile drawer.
  - Ink `#141714`, ink 2 `#3F423C`, muted `#5E5C53` — text and secondary copy
    on bone.
  - Brass `#B08A52` / bright `#DCC191` — rules, indices, metallic brand
    gradient and stage accents.
  - Signal vermilion `#E4501F` (text-safe `#B23A16` on bone, `#F2885C` on dark
    stages) — primary actions and calibrated signals.
  - Verdigris `#1E6E60` / bright `#82BFB0` — data/API/automation accents,
    focus, success and live reads. Steel `#7E939D` is the secondary technical
    accent.
  - Accents carry meaning; all text/background pairs target WCAG AA (4.5:1
    body, 3:1 large). Per-service dossier eyebrows use text-safe
    `--world-accent` tints (`#6E522C` brass, `#1E6E60` verdigris, `#4A6470`
    steel, `#B23A16` vermilion) verified by axe on all ten service pages.
- **Typography:** **Instrument Serif** (self-hosted Regular + Italic) for
  editorial headlines and italic emphasis; **Manrope** (self-hosted variable
  200–800) for body, UI and controls; **JetBrains Mono** (self-hosted variable
  400–600) for uppercase instrument labels, indices, metadata, storyboard
  phases and registration text with generous tracking. Figtree and Anybody
  remain bundled as legacy base fallbacks and are not used for new
  composition. All five families are SIL OFL 1.1; licence texts live in
  `apps/web/public/fonts/licenses/` (including `instrument-serif-OFL.txt`)
  with a combined notice in `apps/web/public/fonts/OFL.txt`.
- **Surfaces and motifs:** bone editorial folio pages with hairline rules,
  registration ticks, numbered indices, brass data linework and deliberate
  negative space; dark basalt instrument panels with fine brass hairlines and
  vermilion/verdigris status accents. Numbering expresses real structure
  (service world index 01–10, process stages, delivery stages). No repeated
  cube/sphere hero, no glassmorphism card wall, no template sections.
- **Brand:** architectural Q monogram (continuous metallic band/ring, angled
  aperture cut, tapered tail crossing the ring) plus two-line QERIS /
  TECHNOLOGIES lockup. The inline `BrandMark` gradient was retuned to mid-tone
  metallic (`#DCC191 → #B08A52 → #8C6A3C → #4F8E82 → #7E939D → #DCC191`) so
  the mark stays legible on bone and basalt; brand SVGs, web copies and
  `favicon.svg` use the Precision in Motion palette. Full usage rules are in
  `brand/README.md`.
- **Dashboard:** task-first tables and editors. Filters sit beside the data they
  affect; counts reconcile with visible rows; labels, values and units sit
  together at reading size. No decorative cards or invented statistics.

## Homepage composition

1. **The Precision Field** (`AtelierHero`) — eyebrow **QERIS TECHNOLOGIES**,
   H1 **“Engineering the next dimension of digital.”** (italic emphasis on
   “next dimension”), supporting copy “We design and build intelligent digital
   experiences, products and technology that move businesses forward.”,
   actions **Start a Project** and **Explore Our Work**, disciplines list
   (Intelligent systems, Software engineering, Experience design, Digital
   products), and a dark-stage five-phase Three.js precision instrument
   (Calibrate · Align · Vector · Flow · Resolve, 20 s loop) with responsive
   desktop/mobile posters, media-scoped preload hints, storyboard rail,
   brand-reveal caption and `Composed still` / `Move to shift the field` hint.
   Pointer movement shifts the field and camera parallax; reduced-motion and
   software-GPU devices see the composed still.
2. **Manifesto** (`BrandManifesto`) — “Independent minds, engineered for what
   comes next.” with three pillars: Intelligence, Engineering, Form.
3. **Capabilities** (`CapabilitiesSection` + `ServiceExplorer`) — “Ten
   disciplines. One connected practice.” with a live dark-stage instrument
   panel and hover/focus/keyboard selection; each row opens its service
   dossier.
4. **Work** (`WorkShowcase`) — “Work, examined in the open.” Published
   projects; the local internal demo is clearly labelled; honest empty state
   when the archive is empty.
5. **Process** (`ProcessSequence`) — “The method behind the matter.” Four
   deliberate stages: Discover & define, Architect & shape, Engineer & verify,
   Launch & hand over.
6. **Expertise** (`ExpertiseSection`) — “Chosen for fitness, not fashion.”
   Working stack grouped as Experience, Intelligence, Platform and Delivery.
7. **Company** (`CompanyChamber`) — “Built on method, not mythology.” Studio
   statement, facts and links in a dark instrument panel.
8. **Insights** — “Notes on intelligent systems.” Rendered only when published
   articles exist.
9. **Finale** (`ConnectionFinale`) — “Let’s build what comes next.” with
   primary enquiry action and capabilities link in a dark basalt panel.

## Copy register — confident, plain, specific

- Plain B2 English with a composed, premium tone. Name the subject, state one
  concrete fact, give the next action. Keep headline metaphors short and avoid
  internal/defensive language on public pages (no “site database”, “admin
  dashboard” in marketing copy, “not a substitute for legal review”,
  “invented filler” disclaimers). Honest disclosures stay visible where they
  belong: internal demo labels and case-study disclosure, truthful email
  status in the confirmation panel, and real data flows in the legal policies.
- Home H1: **“Engineering the next dimension of digital.”** (page UI copy, not
  a stored tagline). Runtime metadata fallback title is **“QERIS Technologies —
  Precision in motion.”**; default description is “QERIS Technologies is an
  independent digital technology company. We design and build intelligent
  digital experiences, products and technology that move businesses forward.”
  The OG/Twitter card uses `/og-image.png` (1200 × 630) with alt “QERIS
  Technologies — Engineering the next dimension of digital”.
- Section headlines use a two-line display pattern with an italic serif `em`
  phrase: “Ten disciplines. / One connected practice.”, “Work, examined / in
  the open.”, “The method behind / the matter.”, “Chosen for fitness, / not
  fashion.”, “Built on method, / not mythology.”, “Let’s build what / comes
  next.” The `/services` index uses “Ten ways of thinking. / One standard of
  craft.”
- Buttons name the action and object in 2–4 words: “Start a Project”, “Explore
  Our Work”, “Enquire about this service”, “Send enquiry”, “Apply filters”,
  “Save changes”, “Publish project”.
- Brand name in running copy: **QERIS Technologies**. Product data still
  defaults the company name to `[COMPANY_NAME]`; `apps/web/src/lib/brand.ts`
  maps that placeholder to “QERIS Technologies” / “QERIS” / “Technologies” for
  public display so bracket text never appears.
- Honest states:
  - Work: “No published projects yet” / “No projects match these filters”;
    internal demo labelled “Internal demo”.
  - Team: “No team profiles published yet”.
  - Insights: “No published articles yet”.
  - Enquiry success: “Email confirmation is not configured on this site, so no
    confirmation email was sent.” when delivery is unconfigured, and a
    reference `ENQ-YYYYMMDD-XXXX` plus what was actually sent.
  - Unconfigured sign-in: “Sign-in is not configured yet. You can still browse
    the site and send an enquiry.”
- Contact privacy note keeps the plain assurance that “Enquiry details are
  visible only to the site owner.”

## Page copy notes

| Page | Opening idea | Evidence / next step |
| --- | --- | --- |
| `/` | Engineering the next dimension of digital. | Precision Field hero, manifesto, capability explorer, work, process, expertise, company, conditional insights, finale CTA |
| `/services` | Services — “Ten disciplines, each with its own way of seeing the problem.” | Capability atlas header (eyebrow “Capability atlas”, facts), `ServiceExplorer` dark instrument panel, three principles (“Ten ways of thinking. One standard of craft.”), CTA band |
| `/services/[slug]` | Named capability with a bespoke precision-instrument scene and dossier hero. | Eyebrow “Capability scene NN / 10”, dossier index nav, problems, what changes, approach, delivery stages, stack & questions, related work, CTA prefilled with the service |
| `/work`, `/work/[slug]` | Selected project write-ups; internal demos clearly labelled. | Filters by category/type/search, case-study fields, demo disclosure |
| `/about` | Independent company organised around systems. | Focus, method principles, “This website, in practice”, next step |
| `/team` | The people behind the work. | Published profiles only; honest empty state |
| `/insights` | Field notes on software systems. | Search/category filters; honest empty state |
| `/contact` | Eight-field project enquiry. | What happens next, privacy note, optional direct contact/payment instructions only when configured |
| `/privacy`, `/terms` | Plain description of data handling and site use. | Actual processors and retention/contact terms; direct payments are instructions only |
| `/admin/*` | Task-first tables and editors. | Real D1 data, status badges, audit trail |

## Content integrity rules

1. No fake clients, logos, testimonials, metrics, team members, histories or
   addresses.
2. No payment identifiers in code; UPI/PhonePe/Paytm/PayPal details come only
   from admin settings and blank values stay hidden. No checkout is implied.
3. Every service world depicts its capability with a distinct precision
   instrument composition, materials, lighting, camera and motion, and ships
   with alt text, a plain summary and a static poster for
   reduced-motion/no-WebGL/software-GPU devices.
4. Copy changes must preserve truthfulness, the 8-field enquiry contract, and
   the public headings asserted by the test suite.
