# Service Animation Specifications

Ten original precision-instrument studies, one per capability, plus the
homepage hero scene. Every service world is a distinct composition with its own
silhouette, materials, lighting, camera and motion logic inside the Precision
in Motion palette (bone enamel, anodised graphite, brass, vermilion and
verdigris on basalt) — no generic particles, floating cubes or decorative
loops. Shared metadata lives in `packages/shared/src/animations.ts`
(`ANIMATION_SPECS`), and `packages/shared/data/services.json` binds each
service to one `animationKey`.

## Shared rendering rules

- **Module structure:** each scene lives in
  `components/three/scenes/<key>.ts` and is composed through
  `components/three/scenes/scene-helpers.ts` (`setupStage()` establishes the
  basalt ground/fog, warm-key/vermilion-rim/verdigris-fill studio lights, an
  optional floor disc and pointer framing) plus `scene-kit.ts`. The ten
  builders are mapped in `service-scenes.ts`.
- **Poster first:** every service page and the explorer render
  `/animations/<key>.webp` (1200 × 750) with alt text from
  `ANIMATION_SPECS[key].posterAlt` and the visible plain-language summary
  `fallbackDescription` in the caption.
- **Renderer:** all ten service worlds run on Three.js through
  `components/three/ServiceSceneCanvas.tsx` → `scene-kit.ts` →
  `service-scenes.ts` → `scenes/*.ts`. Three.js is loaded only via
  `next/dynamic` (no SSR, no initial bundle cost) and only after the stage
  approaches the viewport (`IntersectionObserver`, 260–320 px root margin; the
  explorer also keeps a sticky single stage and remounts its canvas when the
  active capability changes).
- **Hardware WebGL gate:** `lib/webgl.ts` probes WebGL and rejects software
  rasterisers (SwiftShader, llvmpipe, softpipe, software renderers) because
  they render heavy scenes at a few frames per second and block the main
  thread. Those devices, plus no-WebGL browsers, reduced-motion preference and
  failed canvas initialisation, receive the composed still poster instead.
  Captures and 3D tests opt in with `window.__QERIS_FORCE_LIVE_3D__ = true`.
- **Quality scaling:** `scene-kit.ts` `detectQuality()` sets mobile/constrained
  devices to DPR ≤ 1.25, no MSAA and 55% geometry segments; capable desktops
  get DPR ≤ 1.6, MSAA and full segments (cores ≥ 8). Rendering uses ACES
  filmic tone mapping, a procedural PMREM studio environment (warm bone
  softbox, vermilion side strip, verdigris/cool fill, steel back rim, low
  brass bounce) and shadows off for predictable frame times.
- **Lifecycle:** scenes render only while visible (`active`) and playing
  (`playing`); the hero pauses off-screen and in background tabs; the explorer
  pauses when its stage scrolls out. Intersection observers, resize observers
  and animation frames are cleaned up on unmount; geometries, materials and
  textures are disposed. Pointer position feeds controlled parallax/lighting
  where noted.
- **Controls and fallbacks:** service stages expose a keyboard-accessible
  Pause animation / Play animation toggle and an `aria-live="polite"` status
  note. Notes read: “Reduced motion is on — showing the still frame.”,
  “Interactive scene unavailable — showing the still frame.”, “Animation paused.”
  or the scene’s `interactionHint` while live. Canvas elements are
  `aria-hidden="true"`; the poster alt text and summary carry the meaning.
- **Loop:** 12–14 seconds per service scene, seamless (periodic motion or a
  complete cycle returning to the start); the hero runs a 20-second five-phase
  loop.

## Homepage hero — The Precision Field

- **Renderer:** Three.js (`components/three/HeroAtelierCanvas.tsx`), mounted
  dynamically by `components/home/AtelierHero.tsx`.
- **Composition:** a precision instrument on a basalt stage — anodised outer
  bezel, bone-enamel dial, brass rotating rings and tick scales, crosshair
  arms, a compass needle (brass north / vermilion south), an illuminated core
  with a brass equator and glow shell, and a tilted verdigris free-orbit ring.
  A GLSL polar calibration field (rings, radial spokes, sweeping scan,
  travelling pulse and dot grid) sits behind an instanced needle field and
  vermilion beacon prisms.
- **Five-phase choreography (20 s seamless loop, 4 s per phase):**
  1. **Calibrate** — a wide calibrated halo of evenly spaced rings resting in
     depth.
  2. **Align** — sixteen radial spokes pointing inward toward the aperture.
  3. **Vector** — a directed stream of needles pitched along the flow.
  4. **Flow** — a weaving three-dimensional ribbon around the instrument.
  5. **Resolve** — two precision gyroscope halos orbiting the dial.
- **Interaction:** pointer movement shifts the needle field and camera
  parallax; off-screen and background tabs pause the loop. A storyboard rail
  lists the five phases (`precision-phases-wrap`); the caption reads “Composed
  still” when the poster is shown and “Move to shift the field” when live.
- **Posters:** `/hero/atelier-poster.webp` (1320 × 1180) for desktop and
  `/hero/atelier-mobile-poster.webp` (900 × 760) for `max-width: 640px`, served
  through `<picture>` with media-scoped `<link rel="preload">` hints. The still
  is the fallback for reduced motion, software WebGL, no-WebGL and before the
  live canvas is ready.

## Service worlds

### 01. `neural-network` — AI & Machine Learning

- **Title:** The Inference Field
- **Objective:** Show scattered signals passing through measured layers and
  resolving into one clear answer.
- **Renderer / duration:** Three.js / 12 s
- **Scene module:** `components/three/scenes/neural-network.ts`
- **Composition:** layered evaluation rings of bone nodes and brass gateways
  sit in depth while signal threads and glowing accents converge on a single
  vermilion-lit inference core. Layer halos pulse through the four receding
  rings.
- **Interaction hint:** “Move to shift the field; watch the signals resolve at
  the core.”
- **Poster:** `/animations/neural-network.webp`
- **Fallback summary:** “The Inference Field: a lattice of bone nodes and
  signal threads moves through layered evaluation planes, converging on a
  single illuminated inference core.”

### 02. `digital-structure` — Website Development

- **Title:** The Responsive Frame
- **Objective:** Show modular pages and interface frames finding order in a
  precise responsive grid.
- **Renderer / duration:** Three.js / 14 s
- **Scene module:** `components/three/scenes/digital-structure.ts`
- **Composition:** bone-enamel interface panels, graphite rails and glass
  viewports slide from an exploded stack into a measured responsive grid around
  a glowing vermilion alignment cursor, framed by tick rules and depth planes.
- **Interaction hint:** “Move the pointer to shift the grid; watch the frames
  settle into alignment.”
- **Poster:** `/animations/digital-structure.webp`
- **Fallback summary:** “The Responsive Frame: enamel panels, anodised rails
  and glass viewports slide into a measured grid around a vermilion alignment
  cursor.”

### 03. `mobile-interface` — Mobile App Development

- **Title:** Pocket Instruments
- **Objective:** Show two device slabs and their interface tiles moving
  together as one responsive system.
- **Renderer / duration:** Three.js / 12 s
- **Scene module:** `components/three/scenes/mobile-interface.ts`
- **Composition:** two slender bone-and-graphite device slabs hover in tandem
  while modular interface tiles migrate between them along brass signal arcs,
  with vermilion signal beacons marking the exchange.
- **Interaction hint:** “Watch the interface tiles migrate between the two
  devices.”
- **Poster:** `/animations/mobile-interface.webp`
- **Fallback summary:** “Pocket Instruments: two slender device slabs hover in
  tandem while modular interface tiles and signal beacons travel between them.”

### 04. `system-modules` — Custom Software Development

- **Title:** The Component Lattice
- **Objective:** Show independent software modules locking into one engineered
  architecture.
- **Renderer / duration:** Three.js / 14 s
- **Scene module:** `components/three/scenes/system-modules.ts`
- **Composition:** machined graphite and bone-enamel modules assemble into a
  single architectural stack, each block snapping onto brass couplings while a
  verdigris-lit seam grid breathes through the lattice.
- **Interaction hint:** “Follow the modules as they snap into place and the
  lattice breathes.”
- **Poster:** `/animations/system-modules.webp`
- **Fallback summary:** “The Component Lattice: machined blocks and brass
  couplings assemble into a single software architecture, each module snapping
  into measured alignment.”

### 05. `workflow-routing` — Workflow Automation

- **Title:** The Sequence Engine
- **Objective:** Show carriers moving through branching decisions and timed
  editorial cuts.
- **Renderer / duration:** Three.js / 12 s
- **Scene module:** `components/three/scenes/workflow-routing.ts`
- **Composition:** luminous carriers travel branching brass conduits and a
  stepped timeline; each junction routes the next move in a continuous measured
  sequence across the stage.
- **Interaction hint:** “Follow the carriers as they branch, queue and advance
  along the sequence.”
- **Poster:** `/animations/workflow-routing.webp`
- **Fallback summary:** “The Sequence Engine: carriers travel branching
  conduits and a stepped timeline, each decision routing the next move in a
  continuous sequence.”

### 06. `order-flow` — E-commerce Development

- **Title:** The Exchange
- **Objective:** Show curated products, tags and orders moving through a single
  storefront rail.
- **Renderer / duration:** Three.js / 14 s
- **Scene module:** `components/three/scenes/order-flow.ts`
- **Composition:** bone and brass product plinths, price tags and order
  capsules circulate along a closed brass storefront rail while sweeping light
  catches each piece and a checkout gate pulses as every capsule clears it.
- **Interaction hint:** “Watch the order capsules travel the rail and pass the
  checkout marker.”
- **Poster:** `/animations/order-flow.webp`
- **Fallback summary:** “The Exchange: product plinths, tag labels and order
  capsules flow through a circular checkout rail while light sweeps across the
  storefront.”

### 07. `data-insight` — Data Analytics & BI

- **Title:** The Signal Terrain
- **Objective:** Show layered data resolving into clear ridges and measurable
  pathways.
- **Renderer / duration:** Three.js / 12 s
- **Scene module:** `components/three/scenes/data-insight.ts`
- **Composition:** shader-displaced data ridges in brass, bone and verdigris
  rise and fall while a vertical scanning sheet, vermilion scan edge and glow
  trace measured values across the topographic field.
- **Interaction hint:** “Move to scan the terrain; watch the signal ridges rise
  and settle.”
- **Poster:** `/animations/data-insight.webp`
- **Fallback summary:** “The Signal Terrain: layered data ridges in brass, bone
  and verdigris rise and fall while a scanning plane traces the measured
  signal across them.”

### 08. `layout-composition` — UI/UX Design

- **Title:** The Interface Study
- **Objective:** Show grid, type, guides and focus aligning into one clear
  composition.
- **Renderer / duration:** Three.js / 12 s
- **Scene module:** `components/three/scenes/layout-composition.ts`
- **Composition:** a column grid, typographic blocks and Bézier pen guides
  align across a floating glass board while a brass examination lens tests
  proportion and focus.
- **Interaction hint:** “Move the pointer to shift the lens and test the
  composition.”
- **Poster:** `/animations/layout-composition.webp`
- **Fallback summary:** “The Interface Study: a floating grid, typographic
  blocks and Bézier guides align around a magnifying lens that tests proportion
  and focus.”

### 09. `identity-formation` — Branding & Identity

- **Title:** The Mark
- **Objective:** Show identity made physical and carried consistently into
  content frames.
- **Renderer / duration:** Three.js / 12 s
- **Scene module:** `components/three/scenes/identity-formation.ts`
- **Composition:** a glazed ceramic seal and brass stamp rings press around an
  illuminated monogram core, with a sequence of editorial campaign frames
  orbiting like a stamp wheel and a pulse ring marking each impression.
- **Interaction hint:** “Watch the seal turn and the content frames fan out
  around the mark.”
- **Poster:** `/animations/identity-formation.webp`
- **Fallback summary:** “The Mark: a ceramic seal, brass stamp rings and a
  sequence of campaign frames rotate around an illuminated monogram core.”

### 10. `api-roundtrip` — API & Cloud Integration

- **Title:** The Relay
- **Objective:** Show layered services exchanging packets through one connected
  relay.
- **Renderer / duration:** Three.js / 14 s
- **Scene module:** `components/three/scenes/api-roundtrip.ts`
- **Composition:** stacked graphite service monoliths and twin node pylons
  exchange luminous packets along a closed relay spine and over-and-under
  return arcs, with pulsing nodes and beacon antenna on the central stack.
- **Interaction hint:** “Follow the packets as they weave between the connected
  services.”
- **Poster:** `/animations/api-roundtrip.webp`
- **Fallback summary:** “The Relay: stacked service monoliths and interlinked
  node columns exchange luminous packets along a looping relay spine.”

## Poster and asset generation

`scripts/capture-assets.mjs` (`npm run posters`) launches headless Chrome with
forced live 3D, captures each live service scene and the hero on desktop and
mobile, and writes:

- `apps/web/public/animations/*.webp` — ten service posters (1200 × 750)
- `apps/web/public/hero/atelier-poster.webp` — desktop hero still (1320 × 1180)
- `apps/web/public/hero/atelier-mobile-poster.webp` — mobile hero still
  (900 × 760)
- `apps/web/public/og-image.png` — 1200 × 630 social card (bone-folio layout
  with Instrument Serif headline and the hero still)

Hero captures hide page chrome and storyboard layers (`.precision-phases-wrap`)
and capture only the live `.atelier-canvas`. The script requires the local site
and Worker to be running. It uses software WebGL only for capture, matching the
app’s `__QERIS_FORCE_LIVE_3D__` opt-in. Poster alt text and summaries are
checked by the test suite.
