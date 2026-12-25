import * as THREE from "three";
import {
  PALETTE,
  addGlowSprite,
  anodizedMaterial,
  brassMaterial,
  enamelMaterial,
  signalMaterial,
} from "../scene-kit";
import {
  setupStage,
  type ServiceSceneContext,
  type ServiceSceneHandle,
} from "./scene-helpers";

/**
 * THE SIGNAL TERRAIN
 * A shader-displaced data landscape rises in layered ridges of brass, bone
 * and verdigris while a scanning plane traces measured values across it.
 */
export function buildDataInsightScene(ctx: ServiceSceneContext): ServiceSceneHandle {
  const { scene, quality } = ctx;
  const mobile = quality.mobile;
  const root = new THREE.Group();
  scene.add(root);

  const stage = setupStage(ctx, {
    camera: [0, 3.85, 8.6],
    look: [0, -0.15, -0.35],
    fov: 35,
    mobileFov: 44,
    fog: 0.038,
    rim: PALETTE.verdigrisBright,
    rimIntensity: 1.9,
    fill: PALETTE.steel,
    fillIntensity: 1.3,
  });

  root.rotation.set(0.02, 0.04, 0);

  const terrainGeo = new THREE.PlaneGeometry(7.8, 5.4, mobile ? 72 : 132, mobile ? 46 : 88);
  terrainGeo.rotateX(-Math.PI / 2);

  const uniforms = {
    uTime: { value: 0 },
    uScanX: { value: 0 },
    uSignal: { value: new THREE.Color(PALETTE.signal) },
    uBrass: { value: new THREE.Color(PALETTE.brassBright) },
    uVerdigris: { value: new THREE.Color(PALETTE.verdigrisBright) },
    uBone: { value: new THREE.Color(PALETTE.ivory) },
  };

  const terrainMat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vPos;
      varying float vH;

      float ridge(float x, float z, float t) {
        float base = 0.0;
        base += 0.52 * sin(x * 1.05 + 0.55) * cos(z * 0.48 - 0.4);
        base += 0.33 * sin(x * 2.15 - z * 0.72 + t * 0.24 + 0.6);
        base += 0.17 * sin(x * 4.1 + z * 1.4 - t * 0.48);
        base += 0.1 * sin(x * 7.3 - z * 2.2 + t * 0.65);
        float peak = exp(-pow((x + 1.15) * 1.1, 2.0) - pow((z - 0.35) * 1.25, 2.0));
        base += peak * 0.86;
        float trough = exp(-pow((x - 1.55) * 1.25, 2.0) - pow((z + 0.55) * 1.4, 2.0));
        base -= trough * 0.42;
        // Taper the edges so the terrain floats like a measured sample.
        float edge = smoothstep(4.1, 2.9, abs(x)) * smoothstep(2.9, 1.9, abs(z));
        return base * edge;
      }

      void main() {
        vec3 p = position;
        float h = ridge(p.x, p.z, uTime);
        p.y = h + 0.28;
        vH = h;
        vPos = p.xz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uScanX;
      uniform vec3 uSignal;
      uniform vec3 uBrass;
      uniform vec3 uVerdigris;
      uniform vec3 uBone;
      varying vec2 vPos;
      varying float vH;

      void main() {
        float h = vH;
        // Contour lines measured against height.
        float contour = abs(fract(h * 3.4 + 0.5) - 0.5);
        float contourLine = 1.0 - smoothstep(0.0, 0.055, contour);
        float fine = abs(fract(h * 13.0) - 0.5);
        float fineLine = (1.0 - smoothstep(0.0, 0.06, fine)) * 0.35;

        // Cross-section hairline grid on the terrain surface.
        float gridX = 1.0 - smoothstep(0.0, 0.025, abs(fract(vPos.x * 0.9) - 0.5));
        float gridZ = 1.0 - smoothstep(0.0, 0.02, abs(fract(vPos.y * 0.9) - 0.5));
        float grid = max(gridX, gridZ) * 0.18;

        // Color ramp from cool troughs through brass to warm bone crests.
        float warm = smoothstep(-0.55, 0.85, h);
        vec3 low = mix(vec3(0.035, 0.055, 0.052), uVerdigris * 0.55, smoothstep(-0.9, -0.05, h));
        vec3 mid = mix(uVerdigris * 0.9, uBrass, smoothstep(-0.1, 0.42, h));
        vec3 high = mix(uBrass, uBone, smoothstep(0.4, 0.95, h));
        vec3 base = mix(low, mix(mid, high, warm), smoothstep(-0.6, 0.3, h));

        vec3 lineCol = mix(uVerdigris, uBone, smoothstep(0.0, 0.8, h));
        float crest = smoothstep(0.55, 0.95, h);
        vec3 col = base;
        col += lineCol * (contourLine * 0.85 + fineLine) * (0.6 + crest * 0.7);
        col += uBone * grid * 0.5;
        col += uSignal * crest * 0.28;

        // Scanning plane highlight band across the terrain.
        float scanDist = abs(vPos.x - uScanX);
        float scanBand = exp(-scanDist * scanDist * 16.0);
        float scanEdge = exp(-scanDist * 85.0);
        col += mix(uBone, uSignal, 0.45) * scanBand * 0.55;
        col += uSignal * scanEdge * 1.25;

        // Vignette into the basalt stage.
        float radius = length(vPos / vec2(4.1, 2.9));
        float vignette = 1.0 - smoothstep(0.62, 1.02, radius);
        col *= mix(0.28, 1.0, vignette);

        float alpha = smoothstep(1.02, 0.86, radius);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: true,
  });

  const terrain = new THREE.Mesh(terrainGeo, terrainMat);
  root.add(terrain);

  // Solid plinth under the data terrain.
  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(7.6, 0.14, 5.2),
    anodizedMaterial("#101412", 0.4),
  );
  slab.position.y = -0.72;
  root.add(slab);
  const slabTrim = new THREE.Mesh(
    new THREE.BoxGeometry(7.66, 0.04, 0.08),
    brassMaterial(0.28),
  );
  slabTrim.position.set(0, -0.64, 2.6);
  root.add(slabTrim);

  // Vertical scanning sheet riding across the field.
  const scanSheetMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(PALETTE.ivory),
    transparent: true,
    opacity: 0.075,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const scanSheet = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 2.6), scanSheetMat);
  scanSheet.rotation.y = Math.PI / 2;
  scanSheet.position.set(0, 0.75, 0);
  root.add(scanSheet);

  const scanLineMat = new THREE.MeshStandardMaterial({
    color: "#170a06",
    emissive: new THREE.Color(PALETTE.signal),
    emissiveIntensity: 2.8,
    roughness: 0.35,
  });
  const scanLine = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 5.4), scanLineMat);
  scanLine.position.set(0, 0.36, 0);
  root.add(scanLine);

  const scanGlow = addGlowSprite(
    root,
    "rgba(255,150,90,0.75)",
    "rgba(228,80,31,0.16)",
    2.2,
    [0, 0.5, 0],
    0.5,
  );

  // Survey pins marking measured peaks.
  const pinMat = brassMaterial(0.24);
  const bone = enamelMaterial(PALETTE.ivory, 0.18);
  const signal = signalMaterial(PALETTE.signal, 2.6);
  const verdigris = signalMaterial(PALETTE.verdigrisBright, 2.1);
  const pins = new THREE.Group();
  const pinRecords: Array<{ group: THREE.Group; baseH: number; phase: number }> = [];

  const pinPositions: Array<[number, number, THREE.Material]> = [
    [-1.15, 0.35, signal],
    [0.55, -0.85, bone],
    [1.85, 0.6, verdigris],
    [-2.35, -1.1, brassMaterial(0.25)],
    [0.05, 1.25, signal],
  ];
  pinPositions.forEach(([x, z, material], index) => {
    const group = new THREE.Group();
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.18, 8), pinMat);
    stalk.position.y = 0.59;
    const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), material);
    head.position.y = 1.24;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.016, 6, 26), pinMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.74;
    group.add(stalk, head, ring);
    group.position.set(x, 0, z);
    pins.add(group);
    pinRecords.push({ group, baseH: 0.25 + (index % 3) * 0.12, phase: index * 1.3 });
  });
  root.add(pins);

  // Measurement frame around the terrain.
  const frameMat = brassMaterial(0.3);
  for (const x of [-3.95, 3.95]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.4, 10), frameMat);
    rod.position.set(x, 0.35, 2.72);
    root.add(rod);
  }
  const topRule = new THREE.Mesh(new THREE.BoxGeometry(7.94, 0.035, 0.035), frameMat);
  topRule.position.set(0, 1.55, 2.72);
  root.add(topRule);
  for (let i = 0; i < 16; i += 1) {
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.12, 0.014), frameMat);
    tick.position.set(-3.8 + i * 0.506, 1.49, 2.72);
    root.add(tick);
  }

  // Ambient glow under the signal crest.
  const warmGlow = addGlowSprite(
    root,
    "rgba(255,170,110,0.42)",
    "rgba(228,80,31,0.1)",
    6.6,
    [-1.1, 0.2, -0.4],
    0.45,
  );
  const coolGlow = addGlowSprite(
    root,
    "rgba(120,200,186,0.35)",
    "rgba(46,128,113,0.1)",
    6.2,
    [1.5, -0.2, 0.2],
    0.45,
  );

  const baseY = 0.28;

  return {
    resize: (width, height) => stage.resize(width, height),
    update: (time, _dt, pointer) => {
      stage.update(time, pointer);

      root.rotation.y = 0.04 + Math.sin(time * 0.09) * 0.07 + pointer.x * 0.08;
      root.rotation.x = 0.02 - pointer.y * 0.025 + Math.sin(time * 0.07) * 0.012;

      const scanX = Math.sin(time * 0.42) * 3.15;
      uniforms.uTime.value = time;
      uniforms.uScanX.value = scanX;
      scanSheet.position.x = scanX;
      scanLine.position.x = scanX;
      scanLine.position.y =
        baseY +
        0.52 * Math.sin(scanX * 1.05 + 0.55) * Math.cos(0.48 - 0.4) +
        0.33 * Math.sin(scanX * 2.15 + 0.72 + time * 0.24 + 0.6) +
        0.2;
      scanGlow.position.set(scanX, 0.55, 0.1);
      scanLineMat.emissiveIntensity = 2.2 + Math.sin(time * 2.4) * 0.5;
      scanSheetMat.opacity = 0.06 + Math.sin(time * 1.2) * 0.012;
      scanGlow.material.opacity = 0.4 + Math.sin(time * 1.2) * 0.08;

      pinRecords.forEach((pin, index) => {
        pin.group.position.y =
          Math.sin(time * 0.6 + pin.phase) * 0.04 + pin.baseH * 0.35;
        pin.group.children[1]!.rotation.y = time * 0.6 + index;
        pin.group.children[1]!.position.y = 1.24 + Math.sin(time * 1.1 + pin.phase) * 0.04;
      });

      warmGlow.material.opacity = 0.4 + Math.sin(time * 0.5) * 0.06;
      coolGlow.material.opacity = 0.38 + Math.sin(time * 0.45 + 1.6) * 0.06;
    },
  };
}
