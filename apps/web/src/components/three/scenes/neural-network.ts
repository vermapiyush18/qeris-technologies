import * as THREE from "three";
import {
  PALETTE,
  addGlowSprite,
  anodizedMaterial,
  arcMaterial,
  brassMaterial,
  enamelMaterial,
  signalMaterial,
} from "../scene-kit";
import {
  TAU,
  hash,
  seg,
  setupStage,
  type ServiceSceneContext,
  type ServiceSceneHandle,
} from "./scene-helpers";

interface LayerSpec {
  z: number;
  radius: number;
  count: number;
  nodes: THREE.Mesh[];
}

/**
 * THE INFERENCE FIELD
 * Scattered signals enter layered evaluation rings of bone nodes, pass
 * through brass gateways and resolve into one vermilion-lit inference core.
 */
export function buildNeuralNetworkScene(ctx: ServiceSceneContext): ServiceSceneHandle {
  const { scene, quality } = ctx;
  const mobile = quality.mobile;
  const root = new THREE.Group();
  scene.add(root);

  const stage = setupStage(ctx, {
    camera: [0, 1.25, 10.8],
    look: [0, 0.05, -0.35],
    fov: 34,
    mobileFov: 42,
    fog: 0.026,
    floorY: -2.35,
  });

  root.rotation.set(-0.1, 0.2, 0);

  const boneMat = enamelMaterial(PALETTE.ivory, 0.18);
  const brassMat = brassMaterial(0.26);

  const layerSpecs: Array<Omit<LayerSpec, "nodes">> = [
    { z: 2.0, radius: 2.42, count: mobile ? 14 : 18 },
    { z: 0.85, radius: 1.94, count: mobile ? 12 : 16 },
    { z: -0.35, radius: 1.46, count: mobile ? 10 : 14 },
    { z: -1.45, radius: 0.96, count: mobile ? 8 : 10 },
  ];

  const nodeGeo = new THREE.SphereGeometry(0.075, seg(14, quality), seg(10, quality));
  const layers: LayerSpec[] = [];
  const layersGroup = new THREE.Group();
  const layerGroups: Array<{ group: THREE.Group; nodes: THREE.Mesh[] }> = [];
  root.add(layersGroup);

  layerSpecs.forEach((spec, layerIndex) => {
    const group = new THREE.Group();
    group.position.z = spec.z;

    const ringMat = layerIndex === 0 ? brassMat : anodizedMaterial("#2a302d", 0.28);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(spec.radius, layerIndex === 0 ? 0.028 : 0.016, 8, seg(96, quality)),
      ringMat,
    );
    group.add(ring);

    const haloRing = new THREE.Mesh(
      new THREE.TorusGeometry(spec.radius + 0.18, 0.008, 6, seg(84, quality)),
      arcMaterial(PALETTE.verdigrisBright, 0.5, 1.2),
    );
    group.add(haloRing);

    const nodes: THREE.Mesh[] = [];
    for (let i = 0; i < spec.count; i += 1) {
      const angle = (i / spec.count) * TAU + layerIndex * 0.22;
      const node = new THREE.Mesh(
        nodeGeo,
        i % 5 === 0 ? signalMaterial(PALETTE.signal, 1.9) : boneMat,
      );
      node.position.set(
        Math.cos(angle) * spec.radius,
        Math.sin(angle) * spec.radius,
        0,
      );
      node.scale.setScalar(i % 5 === 0 ? 0.82 : 1);
      group.add(node);
      nodes.push(node);
    }

    // Brass index ticks on the outer evaluation plane.
    if (layerIndex === 0 || layerIndex === 2) {
      for (let t = 0; t < 12; t += 1) {
        const angle = (t / 12) * TAU;
        const tick = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 0.02), brassMat);
        tick.position.set(
          Math.cos(angle) * (spec.radius + 0.34),
          Math.sin(angle) * (spec.radius + 0.34),
          0,
        );
        tick.rotation.z = angle;
        group.add(tick);
      }
    }

    layersGroup.add(group);
    layers.push({ ...spec, nodes });
    layerGroups.push({ group, nodes });
  });

  // Connect nodes between adjacent layers with hairline threads.
  const threadPositions: number[] = [];
  for (let l = 0; l < layers.length - 1; l += 1) {
    const a = layers[l]!;
    const b = layers[l + 1]!;
    for (let i = 0; i < a.count; i += 1) {
      const angleA = (i / a.count) * TAU + l * 0.22;
      for (let k = 0; k < 2; k += 1) {
        const j = (i * 3 + k * 5) % b.count;
        const angleB = (j / b.count) * TAU + (l + 1) * 0.22;
        threadPositions.push(
          Math.cos(angleA) * a.radius,
          Math.sin(angleA) * a.radius,
          a.z,
          Math.cos(angleB) * b.radius,
          Math.sin(angleB) * b.radius,
          b.z,
        );
      }
    }
  }
  const threadGeo = new THREE.BufferGeometry();
  threadGeo.setAttribute("position", new THREE.Float32BufferAttribute(threadPositions, 3));
  const threads = new THREE.LineSegments(
    threadGeo,
    new THREE.LineBasicMaterial({
      color: new THREE.Color("#9a9384"),
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  root.add(threads);

  // Inference core behind the evaluation stack.
  const core = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.46, 2),
    signalMaterial(PALETTE.signal, 2.6),
  );
  core.position.z = -2.3;
  root.add(core);

  const coreShell = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.72, 1),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(PALETTE.signal),
      wireframe: true,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  coreShell.position.z = -2.3;
  root.add(coreShell);

  const coreRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.02, 8, seg(72, quality)),
    brassMat,
  );
  coreRing.position.z = -2.3;
  root.add(coreRing);

  const bore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.12, 3.9, 20, 1, true),
    new THREE.MeshStandardMaterial({
      color: "#0e1211",
      metalness: 0.8,
      roughness: 0.3,
      transparent: true,
      opacity: 0.55,
    }),
  );
  bore.rotation.x = Math.PI / 2;
  bore.position.z = -0.25;
  root.add(bore);

  const coreGlow = addGlowSprite(
    root,
    "rgba(255,150,92,0.7)",
    "rgba(228,80,31,0.22)",
    3.2,
    [0, 0, -2.35],
    0.65,
  );

  const coreLight = new THREE.PointLight("#ff8a52", 9, 7, 2);
  coreLight.position.set(0, 0, -2.1);
  root.add(coreLight);

  // Travelling signal pulses follow converging three-point curves.
  const pulseCount = mobile ? 14 : 26;
  const pulseGeo = new THREE.SphereGeometry(0.055, 10, 8);
  const pulseMat = signalMaterial(PALETTE.signalBright, 3.0);
  const pulseMatCool = signalMaterial(PALETTE.verdigrisBright, 2.4);
  const pulses: Array<{ mesh: THREE.Mesh; curve: THREE.CatmullRomCurve3; offset: number; speed: number }> = [];

  for (let i = 0; i < pulseCount; i += 1) {
    const startAngle = hash(i, 1) * TAU;
    const points: THREE.Vector3[] = [];
    layers.forEach((layer, li) => {
      const angle = startAngle + (hash(i, li + 2) - 0.5) * 0.55;
      const radius = layer.radius * (0.94 + hash(i, li + 7) * 0.1);
      points.push(new THREE.Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius, layer.z));
    });
    points.push(new THREE.Vector3(0, 0, -2.3));
    const curve = new THREE.CatmullRomCurve3(points, false, "catmullrom", 0.35);
    const mesh = new THREE.Mesh(pulseGeo, i % 4 === 0 ? pulseMatCool : pulseMat);
    root.add(mesh);
    pulses.push({ mesh, curve, offset: hash(i, 11), speed: 0.16 + hash(i, 12) * 0.1 });
  }

  return {
    resize: (width, height) => stage.resize(width, height),
    update: (time, _dt, pointer) => {
      stage.update(time, pointer);

      root.rotation.y = 0.2 + Math.sin(time * 0.12) * 0.1 + pointer.x * 0.12;
      root.rotation.x = -0.1 - pointer.y * 0.05 + Math.sin(time * 0.08) * 0.02;

      layerGroups.forEach((layer, li) => {
        layer.group.rotation.z = time * (li % 2 === 0 ? 0.06 : -0.045) + li * 0.2;
        layer.group.position.z =
          layerSpecs[li]!.z + Math.sin(time * 0.55 + li * 0.8) * 0.08;
        layer.nodes.forEach((node, ni) => {
          const pulse = 1 + Math.sin(time * 1.1 + ni * 1.4 + li) * 0.16;
          node.scale.setScalar((ni % 5 === 0 ? 0.82 : 1) * pulse);
        });
      });

      threads.rotation.z = 0;

      core.rotation.y = time * 0.4;
      core.rotation.x = time * 0.22;
      coreScale(core, time);
      coreShell.rotation.y = -time * 0.3;
      coreShell.rotation.z = time * 0.18;
      coreRing.rotation.z = time * 0.24;
      coreLight.intensity = 8 + Math.sin(time * 1.4) * 2.6;
      coreGlow.material.opacity = 0.55 + Math.sin(time * 1.4) * 0.14;

      pulses.forEach(({ mesh, curve, offset, speed }) => {
        const t = (time * speed + offset) % 1;
        const point = curve.getPointAt(t);
        mesh.position.copy(point);
        const flash = Math.pow(Math.sin(Math.PI * t), 0.5);
        mesh.scale.setScalar(0.45 + flash * 1.05);
      });
    },
  };
}

function coreScale(core: THREE.Mesh, time: number) {
  core.scale.setScalar(1 + Math.sin(time * 1.6) * 0.08);
}
