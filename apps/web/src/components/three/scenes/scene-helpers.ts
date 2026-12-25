import * as THREE from "three";
import { PALETTE, addFloor, addStudioLights, type SceneQuality } from "../scene-kit";

export interface ServiceSceneContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  quality: SceneQuality;
  width: number;
  height: number;
}

export interface ServiceSceneHandle {
  update: (time: number, dt: number, pointer: { x: number; y: number }) => void;
  resize?: (width: number, height: number) => void;
  dispose?: () => void;
}

export const TAU = Math.PI * 2;

export function seg(base: number, quality: SceneQuality): number {
  return Math.max(6, Math.round(base * quality.segments));
}

export function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = Math.max(0, Math.min(1, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function hash(i: number, salt: number): number {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export interface StageOptions {
  camera?: [number, number, number];
  look?: [number, number, number];
  fov?: number;
  mobileFov?: number;
  fog?: number;
  key?: string;
  keyIntensity?: number;
  rim?: string;
  rimIntensity?: number;
  fill?: string;
  fillIntensity?: number;
  ambient?: number;
  floorY?: number;
  floorColor?: string;
}

export interface Stage {
  update: (time: number, pointer: { x: number; y: number }) => void;
  resize: (width: number, height: number) => void;
}

/**
 * Common dark-stage setup: basalt background + fog, procedural studio lights,
 * optional glazed floor and a framing-safe pointer camera. Every service
 * scene layers its instrument composition on top of this.
 */
export function setupStage(ctx: ServiceSceneContext, options: StageOptions = {}): Stage {
  const { scene, camera, quality } = ctx;
  scene.background = new THREE.Color(PALETTE.ground);
  scene.fog = new THREE.FogExp2(new THREE.Color(PALETTE.ground), options.fog ?? 0.028);

  addStudioLights(scene, {
    key: options.key ?? "#fff1dc",
    keyIntensity: options.keyIntensity ?? 2.5,
    rim: options.rim ?? PALETTE.signal,
    rimIntensity: options.rimIntensity ?? 2.1,
    fill: options.fill ?? PALETTE.verdigrisBright,
    fillIntensity: options.fillIntensity ?? 1.15,
    ambient: options.ambient ?? 0.42,
  });

  if (options.floorY !== undefined) {
    addFloor(scene, options.floorY, {
      color: options.floorColor ?? "#0a0d0c",
      size: 30,
      roughness: 0.32,
      metalness: 0.68,
    });
  }

  const base = new THREE.Vector3(...(options.camera ?? [0, 1.2, 10.4]));
  const look = new THREE.Vector3(...(options.look ?? [0, 0, 0]));
  const desktopFov = options.fov ?? 34;
  const mobileFov = options.mobileFov ?? 41;
  let aspect = Math.max(0.2, ctx.width / Math.max(1, ctx.height));
  let zoom = 1;
  let targetFov = desktopFov;

  const applyFov = () => {
    targetFov = quality.mobile ? mobileFov : desktopFov;
    const narrow = aspect < 0.96;
    zoom = narrow ? Math.min(1.42, 0.96 / aspect) : 1;
    camera.aspect = aspect;
    camera.fov = targetFov;
    camera.updateProjectionMatrix();
  };
  applyFov();

  return {
    resize(width: number, height: number) {
      aspect = Math.max(0.2, width / Math.max(1, height));
      applyFov();
    },
    update(time: number, pointer: { x: number; y: number }) {
      camera.position.set(
        base.x * zoom + pointer.x * 0.42 + Math.sin(time * 0.11) * 0.13,
        base.y * zoom - pointer.y * 0.3 + Math.sin(time * 0.09 + 0.7) * 0.08,
        base.z * zoom,
      );
      camera.lookAt(look);
    },
  };
}

/** Thin luminous line material helper. */
export function hairlineMaterial(
  color: string,
  opacity = 0.5,
  additive = true,
): THREE.LineBasicMaterial {
  return new THREE.LineBasicMaterial({
    color: new THREE.Color(color),
    transparent: true,
    opacity,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    depthWrite: false,
  });
}
