export const ANIMATION_KEYS = [
  "neural-network",
  "digital-structure",
  "mobile-interface",
  "system-modules",
  "workflow-routing",
  "order-flow",
  "data-insight",
  "layout-composition",
  "identity-formation",
  "api-roundtrip",
] as const;

export type AnimationKey = (typeof ANIMATION_KEYS)[number];

export interface AnimationSpec {
  key: AnimationKey;
  /** Art-directed scene title shown alongside the live precision study. */
  title: string;
  objective: string;
  durationSeconds: number;
  renderer: "three" | "canvas2d";
  /** Plain-language summary shown as text alternative and rendered alongside the still poster. */
  fallbackDescription: string;
  posterAlt: string;
  interactionHint: string;
}

/**
 * Each capability carries its own precision study: a distinct instrument
 * silhouette, material story, motion logic and lighting drawn from the
 * Precision in Motion system (bone enamel, anodised graphite, brass, vermilion
 * and verdigris on basalt). Keys are retained for API and data compatibility.
 */
export const ANIMATION_SPECS: Record<AnimationKey, AnimationSpec> = {
  "neural-network": {
    key: "neural-network",
    title: "The Inference Field",
    objective: "Show scattered signals passing through measured layers and resolving into one clear answer.",
    durationSeconds: 12,
    renderer: "three",
    fallbackDescription:
      "The Inference Field: a lattice of bone nodes and signal threads moves through layered evaluation planes, converging on a single illuminated inference core.",
    posterAlt:
      "The Inference Field study: bone-white nodes on a wireframe lattice converge through glowing vermilion and verdigris signal lines on a dark basalt stage.",
    interactionHint: "Move to shift the field; watch the signals resolve at the core.",
  },
  "digital-structure": {
    key: "digital-structure",
    title: "The Responsive Frame",
    objective: "Show modular pages and interface frames finding order in a precise responsive grid.",
    durationSeconds: 14,
    renderer: "three",
    fallbackDescription:
      "The Responsive Frame: enamel panels, anodised rails and glass viewports slide into a measured grid around a vermilion alignment cursor.",
    posterAlt:
      "The Responsive Frame study: layered bone, graphite and glass website panels aligning on a grid around a glowing vermilion cursor.",
    interactionHint: "Move the pointer to shift the grid; watch the frames settle into alignment.",
  },
  "mobile-interface": {
    key: "mobile-interface",
    title: "Pocket Instruments",
    objective: "Show two device slabs and their interface tiles moving together as one responsive system.",
    durationSeconds: 12,
    renderer: "three",
    fallbackDescription:
      "Pocket Instruments: two slender device slabs hover in tandem while modular interface tiles and signal beacons travel between them.",
    posterAlt:
      "Pocket Instruments study: two floating device slabs in bone and graphite linked by modular interface tiles and vermilion signal beacons.",
    interactionHint: "Watch the interface tiles migrate between the two devices.",
  },
  "system-modules": {
    key: "system-modules",
    title: "The Component Lattice",
    objective: "Show independent software modules locking into one engineered architecture.",
    durationSeconds: 14,
    renderer: "three",
    fallbackDescription:
      "The Component Lattice: machined blocks and brass couplings assemble into a single software architecture, each module snapping into measured alignment.",
    posterAlt:
      "The Component Lattice study: interlocking bone, graphite and brass software modules assembling into a measured architectural stack.",
    interactionHint: "Follow the modules as they snap into place and the lattice breathes.",
  },
  "workflow-routing": {
    key: "workflow-routing",
    title: "The Sequence Engine",
    objective: "Show carriers moving through branching decisions and timed editorial cuts.",
    durationSeconds: 12,
    renderer: "three",
    fallbackDescription:
      "The Sequence Engine: carriers travel branching conduits and a stepped timeline, each decision routing the next move in a continuous sequence.",
    posterAlt:
      "The Sequence Engine study: illuminated carriers moving through branching brass conduits and a stepped timeline on a dark stage.",
    interactionHint: "Follow the carriers as they branch, queue and advance along the sequence.",
  },
  "order-flow": {
    key: "order-flow",
    title: "The Exchange",
    objective: "Show curated products, tags and orders moving through a single storefront rail.",
    durationSeconds: 14,
    renderer: "three",
    fallbackDescription:
      "The Exchange: product plinths, tag labels and order capsules flow through a circular checkout rail while light sweeps across the storefront.",
    posterAlt:
      "The Exchange study: bone and brass product plinths and order capsules circulating along a glowing checkout rail.",
    interactionHint: "Watch the order capsules travel the rail and pass the checkout marker.",
  },
  "data-insight": {
    key: "data-insight",
    title: "The Signal Terrain",
    objective: "Show layered data resolving into clear ridges and measurable pathways.",
    durationSeconds: 12,
    renderer: "three",
    fallbackDescription:
      "The Signal Terrain: layered data ridges in brass, bone and verdigris rise and fall while a scanning plane traces the measured signal across them.",
    posterAlt:
      "The Signal Terrain study: layered glowing data ridges in brass, bone and verdigris crossed by a moving scanning plane.",
    interactionHint: "Move to scan the terrain; watch the signal ridges rise and settle.",
  },
  "layout-composition": {
    key: "layout-composition",
    title: "The Interface Study",
    objective: "Show grid, type, guides and focus aligning into one clear composition.",
    durationSeconds: 12,
    renderer: "three",
    fallbackDescription:
      "The Interface Study: a floating grid, typographic blocks and Bézier guides align around a magnifying lens that tests proportion and focus.",
    posterAlt:
      "The Interface Study: floating grid planes, typographic blocks and amber Bézier guides arranged around a magnifying lens.",
    interactionHint: "Move the pointer to shift the lens and test the composition.",
  },
  "identity-formation": {
    key: "identity-formation",
    title: "The Mark",
    objective: "Show identity made physical and carried consistently into content frames.",
    durationSeconds: 12,
    renderer: "three",
    fallbackDescription:
      "The Mark: a ceramic seal, brass stamp rings and a sequence of campaign frames rotate around an illuminated monogram core.",
    posterAlt:
      "The Mark study: a ceramic seal and brass stamp rings rotating around a glowing monogram core, framed by editorial content cards.",
    interactionHint: "Watch the seal turn and the content frames fan out around the mark.",
  },
  "api-roundtrip": {
    key: "api-roundtrip",
    title: "The Relay",
    objective: "Show layered services exchanging packets through one connected relay.",
    durationSeconds: 14,
    renderer: "three",
    fallbackDescription:
      "The Relay: stacked service monoliths and interlinked node columns exchange luminous packets along a looping relay spine.",
    posterAlt:
      "The Relay study: stacked graphite service monoliths linked by luminous arcs and travelling packets on a dark basalt stage.",
    interactionHint: "Follow the packets as they weave between the connected services.",
  },
};

export function isAnimationKey(value: string): value is AnimationKey {
  return (ANIMATION_KEYS as readonly string[]).includes(value);
}
