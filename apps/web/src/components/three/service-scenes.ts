import { buildApiRoundtripScene } from "./scenes/api-roundtrip";
import { buildDataInsightScene } from "./scenes/data-insight";
import { buildDigitalStructureScene } from "./scenes/digital-structure";
import { buildIdentityFormationScene } from "./scenes/identity-formation";
import { buildLayoutCompositionScene } from "./scenes/layout-composition";
import { buildMobileInterfaceScene } from "./scenes/mobile-interface";
import { buildNeuralNetworkScene } from "./scenes/neural-network";
import { buildOrderFlowScene } from "./scenes/order-flow";
import { buildSystemModulesScene } from "./scenes/system-modules";
import { buildWorkflowRoutingScene } from "./scenes/workflow-routing";
import type { ServiceSceneContext, ServiceSceneHandle } from "./scenes/scene-helpers";

export type { ServiceSceneContext, ServiceSceneHandle } from "./scenes/scene-helpers";

export const SERVICE_SCENE_KEYS = [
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

export type ServiceSceneKey = (typeof SERVICE_SCENE_KEYS)[number];

type SceneBuilder = (ctx: ServiceSceneContext) => ServiceSceneHandle;

const BUILDERS: Record<ServiceSceneKey, SceneBuilder> = {
  "neural-network": buildNeuralNetworkScene,
  "digital-structure": buildDigitalStructureScene,
  "mobile-interface": buildMobileInterfaceScene,
  "system-modules": buildSystemModulesScene,
  "workflow-routing": buildWorkflowRoutingScene,
  "order-flow": buildOrderFlowScene,
  "data-insight": buildDataInsightScene,
  "layout-composition": buildLayoutCompositionScene,
  "identity-formation": buildIdentityFormationScene,
  "api-roundtrip": buildApiRoundtripScene,
};

export function buildServiceScene(
  sceneKey: ServiceSceneKey,
  ctx: ServiceSceneContext,
): ServiceSceneHandle {
  const builder = BUILDERS[sceneKey];
  if (!builder) {
    throw new Error(`Unknown precision scene: ${String(sceneKey)}`);
  }
  return builder(ctx);
}
