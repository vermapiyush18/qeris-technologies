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
  title: string;
  objective: string;
  durationSeconds: number;
  renderer: "three" | "canvas2d";
  /** Plain-language summary shown as text alternative and rendered alongside the still poster. */
  fallbackDescription: string;
  posterAlt: string;
  interactionHint: string;
}

/** Each scene depicts the actual subject of its service; no generic particle or cube motifs. */
export const ANIMATION_SPECS: Record<AnimationKey, AnimationSpec> = {
  "neural-network": {
    key: "neural-network",
    title: "A forward pass through a network",
    objective: "Show inputs being weighted through hidden layers into a classification output.",
    durationSeconds: 12,
    renderer: "three",
    fallbackDescription:
      "Three layers of nodes connected by weighted links. Signal pulses travel from input nodes through hidden layers to an output node, brightening the paths that carry the strongest signal.",
    posterAlt: "Diagram of a neural network mid-forward-pass with signal pulses on weighted connections.",
    interactionHint: "Watch signals travel from inputs to the predicted output.",
  },
  "digital-structure": {
    key: "digital-structure",
    title: "Page blocks assembling and reflowing",
    objective: "Show a page structure assembling from components and adapting between wide and narrow layouts.",
    durationSeconds: 12,
    renderer: "canvas2d",
    fallbackDescription:
      "Header, hero, content blocks and footer assemble into a page, then reflow into a narrow stacked layout and back into a wide grid.",
    posterAlt: "A responsive page layout assembled from distinct header, hero, content and footer blocks.",
    interactionHint: "Watch components assemble, then reflow across viewport widths.",
  },
  "mobile-interface": {
    key: "mobile-interface",
    title: "Screens, touch and transition",
    objective: "Show a user tapping through a mobile interface with a screen transition and state change.",
    durationSeconds: 10,
    renderer: "canvas2d",
    fallbackDescription:
      "A phone frame shows a list screen; a touch ripple selects an item and the screen slides to a detail view before returning.",
    posterAlt: "Two phone screens showing a list view transitioning to a detail view after a touch.",
    interactionHint: "Follow the touch point as one screen transitions into the next.",
  },
  "system-modules": {
    key: "system-modules",
    title: "Modules exchanging data",
    objective: "Show independently deployed software modules cooperating through explicit interfaces.",
    durationSeconds: 14,
    renderer: "canvas2d",
    fallbackDescription:
      "An API gateway, auth service, domain service and data store exchange labelled request and response packets along fixed connections.",
    posterAlt: "Interconnected software modules with request and response packets moving between them.",
    interactionHint: "Trace a request as it moves between modules and returns with data.",
  },
  "workflow-routing": {
    key: "workflow-routing",
    title: "A task through decisions",
    objective: "Show a task moving through stages and branching on a decision rule.",
    durationSeconds: 12,
    renderer: "canvas2d",
    fallbackDescription:
      "A task enters a workflow, passes a validation gate, takes one of two decision branches, and reaches a completed state.",
    posterAlt: "A workflow diagram with a task token passing a decision gate into an approved branch.",
    interactionHint: "Watch the task pass the decision gate and follow the active branch.",
  },
  "order-flow": {
    key: "order-flow",
    title: "From product discovery to order",
    objective: "Show product, inventory and order records staying consistent through a purchase.",
    durationSeconds: 14,
    renderer: "canvas2d",
    fallbackDescription:
      "A product card is selected, added to a cart, reserved against inventory, and converted into an order record.",
    posterAlt: "A product moving from catalogue to cart, inventory and order confirmation.",
    interactionHint: "Follow one item from catalogue through inventory to the order record.",
  },
  "data-insight": {
    key: "data-insight",
    title: "Raw rows becoming a plotted insight",
    objective: "Show tabular records being cleaned, aggregated and plotted as a readable trend.",
    durationSeconds: 12,
    renderer: "canvas2d",
    fallbackDescription:
      "Unsorted rows settle into columns, group into aggregates, and draw a trend line with a highlighted change point.",
    posterAlt: "Raw table rows transforming into a plotted trend line with a highlighted insight.",
    interactionHint: "Watch rows group into values and draw the resulting trend.",
  },
  "layout-composition": {
    key: "layout-composition",
    title: "Hierarchy and layout variants",
    objective: "Show typography, spacing and alignment being composed into two competing layouts.",
    durationSeconds: 12,
    renderer: "canvas2d",
    fallbackDescription:
      "A headline, body text and actions move through alignment and spacing variants before settling into a balanced composition with measured guides.",
    posterAlt: "An interface composition with type hierarchy, spacing guides and aligned actions.",
    interactionHint: "Compare the layout variants as guides settle into place.",
  },
  "identity-formation": {
    key: "identity-formation",
    title: "An identity system taking form",
    objective: "Show wordmark, palette and type scale combining into a coherent identity sheet.",
    durationSeconds: 12,
    renderer: "canvas2d",
    fallbackDescription:
      "A set of letterforms, two colour relationships and a type scale align into an identity sheet and small application samples.",
    posterAlt: "An identity sheet combining lettering, a two-colour relationship and typographic samples.",
    interactionHint: "Watch the mark, colours and type scale come together on the sheet.",
  },
  "api-roundtrip": {
    key: "api-roundtrip",
    title: "An application state round-trip",
    objective: "Show a client request, authenticated API handling and persisted state returning to the screen.",
    durationSeconds: 12,
    renderer: "canvas2d",
    fallbackDescription:
      "A client sends an authenticated request to an API, the API writes to a datastore, and confirmed state returns to the client view.",
    posterAlt: "Client, API and datastore connected by a completed request and confirmed state response.",
    interactionHint: "Follow the request and the confirmed state returning to the client.",
  },
};

export function isAnimationKey(value: string): value is AnimationKey {
  return (ANIMATION_KEYS as readonly string[]).includes(value);
}
