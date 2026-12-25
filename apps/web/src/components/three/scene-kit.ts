import * as THREE from "three";

/**
 * QERIS — PRECISION IN MOTION
 * Shared rendering toolkit: basalt/ivory/vermilion instrument palette,
 * procedural studio lighting, precision-machining geometry helpers and a
 * lifecycle-safe render loop. Kept free of DOM state so every scene is
 * deterministic and poster capture is repeatable.
 */
export const PALETTE = {
  ground: "#0B0E0D",
  surface: "#111514",
  graphite: "#1B201E",
  ivory: "#F2EEE4",
  bone: "#E7DFCF",
  silver: "#B8B5AB",
  muted: "#7E7D73",
  brass: "#B08A52",
  brassBright: "#DCC191",
  signal: "#E4501F",
  signalBright: "#FF6B3A",
  signalDeep: "#B83915",
  verdigris: "#2E8071",
  verdigrisBright: "#82BFB0",
  steel: "#7E939D",
  // Compatibility aliases retained for shared scene code and data themes.
  obsidian: "#0B0E0D",
  charcoal: "#111514",
  elevated: "#1B201E",
  pearl: "#F2EEE4",
  champagne: "#DCC191",
  cobalt: "#7E939D",
  cyan: "#82BFB0",
  violet: "#8C7BA6",
  rose: "#B78E82",
} as const;

export interface SceneQuality {
  mobile: boolean;
  dpr: number;
  antialias: boolean;
  segments: number;
}

export function detectQuality(): SceneQuality {
  if (typeof window === "undefined") {
    return { mobile: true, dpr: 1, antialias: false, segments: 0.55 };
  }
  const narrow = window.innerWidth < 820;
  const coarse = window.matchMedia?.("(pointer: coarse)").matches ?? false;
  const cores = navigator.hardwareConcurrency || 4;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory || 4;
  const constrained = narrow || coarse || cores <= 4 || memory <= 4;
  if (constrained) {
    return {
      mobile: true,
      dpr: Math.min(window.devicePixelRatio || 1, 1.25),
      antialias: false,
      segments: 0.58,
    };
  }
  return {
    mobile: false,
    dpr: Math.min(window.devicePixelRatio || 1, 1.5),
    antialias: true,
    segments: cores >= 8 ? 1 : 0.8,
  };
}

export function createRenderer(
  canvas: HTMLCanvasElement,
  quality: SceneQuality,
  exposure = 1.08,
): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: quality.antialias,
    alpha: false,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(quality.dpr);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;
  renderer.shadowMap.enabled = false;
  return renderer;
}

/**
 * Procedural studio environment rendered through PMREM. A warm bone overhead
 * softbox, a sharp vermilion side strip, a verdigris/cool fill and a low brass
 * bounce give enamel, brushed metal, glass and dark anodised surfaces depth
 * without external HDR assets.
 */
export function createStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x050707);

  const addPanel = (
    width: number,
    height: number,
    position: [number, number, number],
    hex: string,
    intensity: number,
    lookAt: [number, number, number] = [0, 0.4, 0],
  ) => {
    const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    material.color.set(hex).multiplyScalar(intensity);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
    mesh.position.set(...position);
    mesh.lookAt(...lookAt);
    envScene.add(mesh);
  };

  // Overhead warm softbox with a narrow bright strip inside it.
  addPanel(11, 3.2, [0, 8.4, 2.2], "#f4efe4", 2.35);
  addPanel(6.5, 0.65, [0, 8.2, 2.8], "#fffaf0", 4.0);
  // Left front cool/verdigris key strip.
  addPanel(1.1, 9.5, [-7.4, 2.4, 3.1], "#bfe0d6", 3.2);
  // Right rear vermilion accent strip.
  addPanel(0.95, 9.0, [7.0, 2.6, -2.0], "#ff7444", 3.4);
  // Cool steel back rim panel.
  addPanel(6.8, 3.4, [-1.5, 3.6, -9.2], "#7e939d", 2.0);
  // Subtle warm brass bounce below.
  addPanel(12, 12, [0, -6.2, 0], "#43392a", 0.85);
  // Small warm ivory accent near camera-right for crisp edge highlights.
  addPanel(0.8, 4.2, [6.2, 4.4, 4.8], "#e9d9bd", 2.6);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(envScene, 0.035, 0.1, 80);
  envScene.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
    if (Array.isArray(mat)) mat.forEach((item) => item.dispose());
    else mat?.dispose();
  });
  pmrem.dispose();
  return target.texture;
}

export function addStudioLights(
  scene: THREE.Scene,
  options: {
    key?: string;
    keyIntensity?: number;
    rim?: string;
    rimIntensity?: number;
    fill?: string;
    fillIntensity?: number;
    ambient?: number;
  } = {},
): THREE.Group {
  const group = new THREE.Group();
  group.name = "studio-lights";

  const hemi = new THREE.HemisphereLight(PALETTE.bone, "#0b0a09", options.ambient ?? 0.45);
  group.add(hemi);

  const key = new THREE.DirectionalLight(options.key ?? "#fff1de", options.keyIntensity ?? 2.6);
  key.position.set(-5.0, 6.2, 5.4);
  group.add(key);

  const rim = new THREE.DirectionalLight(options.rim ?? PALETTE.signal, options.rimIntensity ?? 2.2);
  rim.position.set(5.6, 2.8, -4.8);
  group.add(rim);

  const fill = new THREE.DirectionalLight(options.fill ?? PALETTE.verdigris, options.fillIntensity ?? 1.1);
  fill.position.set(-5.2, -0.6, 2.8);
  group.add(fill);

  scene.add(group);
  return group;
}

/** Radial glow sprite texture. */
export function glowTexture(center: string, mid: string, size = 128): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, center);
  grad.addColorStop(0.32, mid);
  grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function addGlowSprite(
  parent: THREE.Object3D,
  center: string,
  mid: string,
  scale: number,
  position: [number, number, number],
  opacity = 1,
): THREE.Sprite {
  const material = new THREE.SpriteMaterial({
    map: glowTexture(center, mid, 256),
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.setScalar(scale);
  sprite.position.set(...position);
  parent.add(sprite);
  return sprite;
}

/* --------------------------------------------------------------------------
   Materials — bone enamel, brushed brass, anodised graphite, signal lights
   -------------------------------------------------------------------------- */
export function enamelMaterial(color: string = PALETTE.ivory, roughness = 0.2): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    metalness: 0.18,
    roughness,
    envMapIntensity: 1.35,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
  });
}

export function anodizedMaterial(color: string = PALETTE.graphite, roughness = 0.34): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    metalness: 0.86,
    roughness,
    envMapIntensity: 1.2,
    clearcoat: 0.3,
    clearcoatRoughness: 0.3,
  });
}

export function brassMaterial(roughness = 0.3): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: PALETTE.brass,
    metalness: 1,
    roughness,
    envMapIntensity: 1.45,
    clearcoat: 0.2,
    clearcoatRoughness: 0.28,
  });
}

export function signalMaterial(color: string = PALETTE.signal, intensity = 2.6): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: "#120604",
    emissive: new THREE.Color(color),
    emissiveIntensity: intensity,
    roughness: 0.35,
    metalness: 0.1,
  });
}

export function metalMaterial(
  color: string = PALETTE.silver,
  roughness = 0.24,
  envIntensity = 1.35,
): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    metalness: 1,
    roughness,
    envMapIntensity: envIntensity,
    clearcoat: 0.35,
    clearcoatRoughness: 0.22,
  });
}

export function champagneMaterial(roughness = 0.26): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: PALETTE.brassBright,
    metalness: 1,
    roughness,
    envMapIntensity: 1.5,
    clearcoat: 0.3,
    clearcoatRoughness: 0.24,
  });
}

export function glassMaterial(
  color: string = "#bfd4ce",
  opacity = 0.26,
): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    metalness: 0,
    roughness: 0.05,
    transparent: true,
    opacity,
    envMapIntensity: 2.0,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    iridescence: 0.4,
    iridescenceIOR: 1.32,
    iridescenceThicknessMinimum: 140,
    iridescenceThicknessMaximum: 460,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
}

export function frostedMaterial(
  color: string = "#a9bab5",
  opacity = 0.32,
  roughness = 0.34,
): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    metalness: 0.06,
    roughness,
    transparent: true,
    opacity,
    envMapIntensity: 1.5,
    clearcoat: 0.8,
    clearcoatRoughness: 0.25,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
}

export function iridescentMaterial(color = "#eef0e8"): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    metalness: 0.35,
    roughness: 0.1,
    envMapIntensity: 1.8,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    iridescence: 0.7,
    iridescenceIOR: 1.36,
    iridescenceThicknessMinimum: 160,
    iridescenceThicknessMaximum: 700,
  });
}

export function stoneMaterial(color = "#141817"): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    metalness: 0.5,
    roughness: 0.44,
    envMapIntensity: 0.8,
  });
}

export function emissiveMaterial(color: string, intensity = 2.2): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: "#060606",
    emissive: new THREE.Color(color),
    emissiveIntensity: intensity,
    roughness: 0.4,
    metalness: 0,
  });
}

export function ceramicMaterial(color = "#171B19", roughness = 0.28): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    metalness: 0.72,
    roughness,
    envMapIntensity: 1.05,
    clearcoat: 0.7,
    clearcoatRoughness: 0.18,
  });
}

/* --------------------------------------------------------------------------
   Geometry helpers — rounded plates, frames, precision tick rings, ticks
   -------------------------------------------------------------------------- */
export function roundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const x = -width / 2;
  const y = -height / 2;
  const r = Math.min(radius, width / 2, height / 2);
  const shape = new THREE.Shape();
  shape.moveTo(x + r, y);
  shape.lineTo(x + width - r, y);
  shape.absarc(x + width - r, y + r, r, -Math.PI / 2, 0, false);
  shape.lineTo(x + width, y + height - r);
  shape.absarc(x + width - r, y + height - r, r, 0, Math.PI / 2, false);
  shape.lineTo(x + r, y + height);
  shape.absarc(x + r, y + height - r, r, Math.PI / 2, Math.PI, false);
  shape.lineTo(x, y + r);
  shape.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  shape.closePath();
  return shape;
}

export function roundedRectHole(width: number, height: number, radius: number): THREE.Path {
  const x = -width / 2;
  const y = -height / 2;
  const r = Math.min(radius, width / 2, height / 2);
  const path = new THREE.Path();
  path.moveTo(x + r, y);
  path.absarc(x + r, y + r, r, -Math.PI / 2, -Math.PI, true);
  path.lineTo(x, y + height - r);
  path.absarc(x + r, y + height - r, r, Math.PI, Math.PI / 2, true);
  path.lineTo(x + width - r, y + height);
  path.absarc(x + width - r, y + height - r, r, Math.PI / 2, 0, true);
  path.lineTo(x + width, y + r);
  path.absarc(x + width - r, y + r, r, 0, -Math.PI / 2, true);
  path.closePath();
  return path;
}

export function frameGeometry(
  outerWidth: number,
  outerHeight: number,
  outerRadius: number,
  innerWidth: number,
  innerHeight: number,
  innerRadius: number,
  depth = 0.08,
  bevel = 0.018,
  curveSegments = 12,
): THREE.ExtrudeGeometry {
  const shape = roundedRectShape(outerWidth, outerHeight, outerRadius);
  shape.holes.push(roundedRectHole(innerWidth, innerHeight, innerRadius));
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments,
  });
  geometry.translate(0, 0, -depth / 2);
  geometry.computeVertexNormals();
  return geometry;
}

export function plateGeometry(
  width: number,
  height: number,
  radius: number,
  depth = 0.06,
  bevel = 0.012,
  curveSegments = 12,
): THREE.ExtrudeGeometry {
  const shape = roundedRectShape(width, height, radius);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments,
  });
  geometry.translate(0, 0, -depth / 2);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * A circular instrument bezel of radial tick marks lying in the XY plane.
 * Great for precision dials, phase rings and measuring frames.
 */
export function tickRing(
  radius: number,
  count: number,
  length: number,
  thickness: number,
  material: THREE.Material,
  majorEvery = 5,
  majorScale = 1.9,
): THREE.Group {
  const group = new THREE.Group();
  const baseGeometry = new THREE.BoxGeometry(length, thickness, thickness * 0.8);
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2;
    const major = i % majorEvery === 0;
    const tick = new THREE.Mesh(baseGeometry, material);
    const r = radius + (major ? length * 0.35 : 0);
    tick.position.set(Math.cos(angle) * r, Math.sin(angle) * r, 0);
    tick.rotation.z = angle;
    tick.scale.x = major ? majorScale : 1;
    group.add(tick);
  }
  return group;
}

/** A thin ring with a partial arc — used as a circulating signal trace. */
export function arcMaterial(color: string, opacity = 0.9, intensity = 2.4): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: "#0d0705",
    emissive: new THREE.Color(color),
    emissiveIntensity: intensity,
    roughness: 0.35,
    metalness: 0.1,
    transparent: true,
    opacity,
  });
}

/** Points along a tube for routed luminous pathways. */
export function tubeAlong(
  points: THREE.Vector3[],
  radius: number,
  material: THREE.Material,
  options: { tubular?: number; radial?: number; closed?: boolean; curve?: "catmull" | "quadratic" | "line" } = {},
): { mesh: THREE.Mesh; curve: THREE.Curve<THREE.Vector3> } {
  let curve: THREE.Curve<THREE.Vector3>;
  if (options.curve === "quadratic" && points.length >= 3) {
    curve = new THREE.QuadraticBezierCurve3(points[0]!, points[1]!, points[2]!);
  } else if (options.curve === "line") {
    curve = new THREE.LineCurve3(points[0]!, points[points.length - 1]!);
  } else {
    curve = new THREE.CatmullRomCurve3(points, options.closed ?? false, "catmullrom", 0.45);
  }
  const geometry = new THREE.TubeGeometry(
    curve,
    options.tubular ?? 64,
    radius,
    options.radial ?? 6,
    options.closed ?? false,
  );
  return { mesh: new THREE.Mesh(geometry, material), curve };
}

/** Draws a rounded rectangle path on a 2D canvas (centered). */
export function traceRoundedRect(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  width: number,
  height: number,
  radius: number,
): void {
  const x = cx - width / 2;
  const y = cy - height / 2;
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.arcTo(x + width, y, x + width, y + r, r);
  ctx.lineTo(x + width, y + height - r);
  ctx.arcTo(x + width, y + height, x + width - r, y + height, r);
  ctx.lineTo(x + r, y + height);
  ctx.arcTo(x, y + height, x, y + height - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

export function canvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, width: number, height: number) => void,
  options: { srgb?: boolean } = {},
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  draw(ctx, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = options.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

/** Glazed dark floor plane with a soft circular vignette texture. */
export function addFloor(
  scene: THREE.Scene,
  y: number,
  options: { color?: string; size?: number; roughness?: number; metalness?: number; opacity?: number } = {},
): THREE.Mesh {
  const material = new THREE.MeshPhysicalMaterial({
    color: options.color ?? "#0d1110",
    metalness: options.metalness ?? 0.72,
    roughness: options.roughness ?? 0.28,
    envMapIntensity: 0.9,
    transparent: options.opacity !== undefined,
    opacity: options.opacity ?? 1,
  });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(options.size ?? 24, 64), material);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = y;
  scene.add(floor);
  return floor;
}

/* --------------------------------------------------------------------------
   Disposal + render loop
   -------------------------------------------------------------------------- */
export function disposeScene(root: THREE.Object3D): void {
  root.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    const material = mesh.material as THREE.Material | THREE.Material[] | undefined;
    if (!material) return;
    const list = Array.isArray(material) ? material : [material];
    list.forEach((mat) => {
      const record = mat as unknown as Record<string, unknown>;
      for (const value of Object.values(record)) {
        if (value && typeof value === "object" && "isTexture" in value) {
          (value as THREE.Texture).dispose();
        }
      }
      mat.dispose();
    });
  });
}

export interface RenderLoopOptions {
  canvas: HTMLCanvasElement;
  active: boolean;
  playing: boolean;
  onReady?: () => void;
  setup: (ctx: {
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    quality: SceneQuality;
    width: number;
    height: number;
  }) => {
    update: (time: number, dt: number, pointer: { x: number; y: number }) => void;
    resize?: (width: number, height: number, camera: THREE.PerspectiveCamera) => void;
    render?: (renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera) => void;
    dispose?: () => void;
  };
  cameraFov?: number;
  exposure?: number;
}

export interface SceneController {
  setActive: (active: boolean) => void;
  setPlaying: (playing: boolean) => void;
  dispose: () => void;
}

export function mountScene(options: RenderLoopOptions): SceneController {
  const { canvas, setup } = options;
  const quality = detectQuality();
  const renderer = createRenderer(canvas, quality, options.exposure ?? 1.08);
  const scene = new THREE.Scene();
  scene.environment = createStudioEnvironment(renderer);
  const camera = new THREE.PerspectiveCamera(options.cameraFov ?? 34, 1, 0.1, 140);

  const rect = canvas.getBoundingClientRect();
  let width = Math.max(1, Math.floor(rect.width || canvas.clientWidth || 1));
  let height = Math.max(1, Math.floor(rect.height || canvas.clientHeight || 1));
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  const state = setup({ renderer, scene, camera, quality, width, height });
  const pointer = { x: 0, y: 0 };
  const targetPointer = { x: 0, y: 0 };
  let active = options.active;
  let playing = options.playing;
  let raf = 0;
  let last = performance.now();
  let elapsed = 0;
  let readyFired = false;
  let disposed = false;

  const draw = (dt: number, advance: boolean) => {
    if (advance) elapsed += dt;
    pointer.x += (targetPointer.x - pointer.x) * Math.min(1, dt * 4 + 0.08);
    pointer.y += (targetPointer.y - pointer.y) * Math.min(1, dt * 4 + 0.08);
    state.update(elapsed, dt, pointer);
    if (state.render) state.render(renderer, scene, camera);
    else renderer.render(scene, camera);
    if (!readyFired) {
      readyFired = true;
      options.onReady?.();
    }
  };

  const tick = (now: number) => {
    raf = 0;
    if (disposed || !active || !playing) return;
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    draw(dt, true);
    raf = requestAnimationFrame(tick);
  };

  const start = () => {
    if (disposed || raf || !active || !playing) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };

  // First frame always renders so the composed poster can hand over cleanly.
  draw(0, false);
  start();

  const refreshStatic = () => {
    if (!active || !playing) draw(0, false);
  };

  const onPointer = (event: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    const cx = box.left + box.width / 2;
    const cy = box.top + box.height / 2;
    const nx = (event.clientX - cx) / Math.max(1, window.innerWidth / 2);
    const ny = (event.clientY - cy) / Math.max(1, window.innerHeight / 2);
    targetPointer.x = Math.max(-1.4, Math.min(1.4, nx));
    targetPointer.y = Math.max(-1.4, Math.min(1.4, ny));
  };
  window.addEventListener("pointermove", onPointer, { passive: true });

  const onVisibility = () => {
    if (document.hidden) {
      cancelAnimationFrame(raf);
      raf = 0;
    } else {
      start();
    }
  };
  document.addEventListener("visibilitychange", onVisibility);

  const observer =
    typeof ResizeObserver !== "undefined"
      ? new ResizeObserver(() => {
          if (disposed) return;
          const box = canvas.getBoundingClientRect();
          const nextW = Math.max(1, Math.floor(box.width));
          const nextH = Math.max(1, Math.floor(box.height));
          if (nextW === width && nextH === height) return;
          width = nextW;
          height = nextH;
          renderer.setSize(width, height, false);
          camera.aspect = width / height;
          camera.updateProjectionMatrix();
          state.resize?.(width, height, camera);
          if (readyFired) draw(0, false);
        })
      : null;
  observer?.observe(canvas);

  return {
    setActive(next: boolean) {
      if (active === next) return;
      active = next;
      if (next) start();
      else {
        cancelAnimationFrame(raf);
        raf = 0;
        refreshStatic();
      }
    },
    setPlaying(next: boolean) {
      if (playing === next) return;
      playing = next;
      if (next) start();
      else {
        cancelAnimationFrame(raf);
        raf = 0;
        refreshStatic();
      }
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("visibilitychange", onVisibility);
      observer?.disconnect();
      state.dispose?.();
      disposeScene(scene);
      scene.environment?.dispose();
      renderer.dispose();
    },
  };
}
