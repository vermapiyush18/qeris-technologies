# Service Animation Specifications

Ten original scenes, one per service. Each scene explains its service's real subject; none uses generic particles, floating cubes or decorative loops. Shared contract metadata lives in `packages/shared/src/animations.ts` (`ANIMATION_SPECS`), and the canonical service list in `packages/shared/data/services.json` binds each service to one `animationKey`.

## Shared rendering rules

- **Poster first:** `/public/animations/<key>.webp` is rendered server-side with alt text from `ANIMATION_SPECS[key].posterAlt` and a visible summary from `fallbackDescription`.
- **Progressive mount:** the interactive scene loads only on desktop-width fine-pointer devices, when motion is allowed, and when the stage is near the viewport. Phones, reduced-motion users and no-JS visitors see the poster and summary.
- **Renderer:** nine Canvas 2D scenes share `useCanvasScene` (DPR capped at 2, ResizeObserver, IntersectionObserver pause, `visibilitychange`, cleanup, reduced-motion listener). `neural-network` uses Three.js loaded via `next/dynamic` so WebGL stays off every other route.
- **Controls:** a keyboard-accessible Pause/Play button; reduced motion jumps straight to the still frame without animation. If WebGL fails, the poster remains with an accessible note.
- **Loop:** 10–16 seconds, seamless (periodic functions or a state cycle returning to the start). Restrained Afterimage palette, controlled depth and lighting.
- **Accessibility:** the stage has a text alternative describing what happens, and the poster has alt text. Canvas is `aria-hidden="true"`.

## 1. `neural-network` — AI & Machine Learning

- **Title:** A forward pass through a network
- **Objective:** inputs weighted through hidden layers into a classification output.
- **Renderer / duration:** Three.js / 12 s
- **Scene:** three layers of nodes in shallow 3D space; weighted links brighten as signal pulses travel left to right; the strongest path reaches the output node and settles into a classification readout before repeating.
- **Poster:** mid-forward-pass frame with highlighted strongest path.
- **Fallback:** three layers of nodes connected by weighted links; pulses travel through hidden layers to an output node.

## 2. `digital-structure` — Website Development

- **Title:** Page blocks assembling and reflowing
- **Objective:** page structure assembling from components and adapting between wide and narrow layouts.
- **Renderer / duration:** Canvas 2D / 12 s
- **Scene:** header, hero, content blocks and footer settle into a desktop grid, reflow into a stacked phone layout, then return to the wide grid; measured guides show the breakpoints.
- **Poster:** assembled desktop page layout.
- **Fallback:** header, hero, content and footer assemble, then reflow between narrow and wide layouts.

## 3. `mobile-interface` — Mobile App Development

- **Title:** Screens, touch and transition
- **Objective:** a user tapping through a mobile interface with a screen transition and state change.
- **Renderer / duration:** Canvas 2D / 10 s
- **Scene:** a phone frame holds a list screen; a touch ripple selects a row; the list slides out to a detail screen with a selected-state highlight, then returns to the start.
- **Poster:** list screen transitioning to detail view after a touch.
- **Fallback:** touch ripple on a list item, screen slides to detail view, then returns.

## 4. `system-modules` — Custom Software Development

- **Title:** Modules exchanging data
- **Objective:** independently deployed software modules cooperating through explicit interfaces.
- **Renderer / duration:** Canvas 2D / 14 s
- **Scene:** API gateway, auth service, domain service and data store connected by fixed links; labelled request and response packets traverse the path and return confirmed state.
- **Poster:** interconnected modules with packets in flight.
- **Fallback:** gateway, auth, domain and store exchange labelled request and response packets along fixed connections.

## 5. `workflow-routing` — Workflow Automation

- **Title:** A task through decisions
- **Objective:** a task moving through stages and branching on a decision rule.
- **Renderer / duration:** Canvas 2D / 12 s
- **Scene:** task token enters intake, passes a validation gate, follows an approved branch (with the rejected branch dimmed) and reaches a completed state before resetting.
- **Poster:** token passing the decision gate on the approved branch.
- **Fallback:** task passes a validation gate, takes one of two branches, and reaches completion.

## 6. `order-flow` — E-commerce Development

- **Title:** From product discovery to order
- **Objective:** product, inventory and order records staying consistent through a purchase.
- **Renderer / duration:** Canvas 2D / 14 s
- **Scene:** product card selected → cart line added → inventory reserved (count decrements) → order record created with matching line; state returns to catalogue to loop.
- **Poster:** product moving from catalogue through cart and inventory to an order record.
- **Fallback:** product card is selected, added to cart, reserved against inventory, converted to an order.

## 7. `data-insight` — Data Analytics & BI

- **Title:** Raw rows becoming a plotted insight
- **Objective:** tabular records cleaned, aggregated and plotted as a readable trend.
- **Renderer / duration:** Canvas 2D / 12 s
- **Scene:** unsorted rows align into columns, group into monthly aggregates, then draw a trend line with one highlighted change point; labels remain readable at poster scale.
- **Poster:** table rows transforming into a plotted trend with a highlighted change point.
- **Fallback:** unsorted rows settle into columns, group into aggregates, draw a trend with a highlighted change point.

## 8. `layout-composition` — UI/UX Design

- **Title:** Hierarchy and layout variants
- **Objective:** typography, spacing and alignment composed into competing layouts.
- **Renderer / duration:** Canvas 2D / 12 s
- **Scene:** headline, body text and actions move through alignment and spacing variants against measured guides, settling into a balanced composition.
- **Poster:** settled composition with type hierarchy, spacing guides and aligned actions.
- **Fallback:** headline, body and actions shift through alignment variants before settling with measured guides.

## 9. `identity-formation` — Branding & Identity

- **Title:** An identity system taking form
- **Objective:** wordmark, palette and type scale combining into an identity sheet.
- **Renderer / duration:** Canvas 2D / 12 s
- **Scene:** letterforms, two colour relationships and a type scale align onto an identity sheet with small application samples; no invented brand name is shown.
- **Poster:** identity sheet combining lettering, two colours and typographic samples.
- **Fallback:** letterforms, two colours and a type scale align into an identity sheet and application samples.

## 10. `api-roundtrip` — API & Cloud Integration

- **Title:** An application state round-trip
- **Objective:** client request, authenticated API handling and persisted state returning to the screen.
- **Renderer / duration:** Canvas 2D / 12 s
- **Scene:** client view sends an authenticated request; API handler verifies and writes to a datastore; confirmed state travels back and updates the client view.
- **Poster:** client, API and datastore joined by a completed round-trip.
- **Fallback:** client sends authenticated request, API writes to datastore, confirmed state returns to client view.

## Poster generation

`scripts/generate-posters.mjs` renders deterministic key frames into `apps/web/public/animations/*.webp` using the same geometry as the live scenes (Canvas via headless Chrome when available, or a documented deterministic SVG→WebP fallback). Posters are checked for size and alt-text parity in visual tests.
