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
  hash,
  seg,
  setupStage,
  smoothstep,
  type ServiceSceneContext,
  type ServiceSceneHandle,
} from "./scene-helpers";

/**
 * THE SEQUENCE ENGINE
 * Luminous carriers travel branching brass conduits and a stepped timeline,
 * each junction routing the next move in a continuous measured sequence.
 */
export function buildWorkflowRoutingScene(ctx: ServiceSceneContext): ServiceSceneHandle {
  const { scene, quality } = ctx;
  const mobile = quality.mobile;
  const root = new THREE.Group();
  scene.add(root);

  const stage = setupStage(ctx, {
    camera: [0.1, 1.15, 10.9],
    look: [0.1, -0.05, 0],
    fov: 34,
    mobileFov: 43,
    fog: 0.024,
    floorY: -2.3,
  });

  root.rotation.set(0.02, 0.12, 0);

  const bone = enamelMaterial(PALETTE.ivory, 0.18);
  const graphite = anodizedMaterial("#1b211f", 0.32);
  const dark = anodizedMaterial("#111514", 0.4);
  const brass = brassMaterial(0.25);
  const signal = signalMaterial(PALETTE.signal, 2.7);
  const verdigris = signalMaterial(PALETTE.verdigrisBright, 2.2);
  const boneSoft = enamelMaterial(PALETTE.bone, 0.28);

  // ------------------------------------------------------------------------
  // Branching conduit network
  // ------------------------------------------------------------------------
  const entry = new THREE.Vector3(-3.15, 0.72, 0.35);
  const junctionA = new THREE.Vector3(-1.55, 0.72, 0.35);
  const branchTop = new THREE.Vector3(-0.55, 1.52, 0.2);
  const branchMid = new THREE.Vector3(-1.05, 0.42, 0.85);
  const branchLow = new THREE.Vector3(-0.6, -0.42, 0.15);
  const junctionTop = new THREE.Vector3(0.55, 1.72, -0.05);
  const junctionMid = new THREE.Vector3(0.42, 0.42, 1.05);
  const junctionLow = new THREE.Vector3(0.86, -0.62, 0.15);
  const endTop = new THREE.Vector3(2.85, 1.5, 0.1);
  const endMid = new THREE.Vector3(2.65, 0.34, 0.72);
  const endLow = new THREE.Vector3(2.75, -0.95, 0.35);

  const paths: Array<{ points: THREE.Vector3[]; color: string; junction: THREE.Vector3 }> = [
    {
      points: [entry, junctionA, branchTop, junctionTop, endTop],
      color: PALETTE.signal,
      junction: junctionTop,
    },
    {
      points: [entry, junctionA, branchMid, junctionMid, endMid],
      color: PALETTE.brassBright,
      junction: junctionMid,
    },
    {
      points: [entry, junctionA, branchLow, junctionLow, endLow],
      color: PALETTE.verdigrisBright,
      junction: junctionLow,
    },
  ];

  const curves: THREE.CatmullRomCurve3[] = [];
  const conduits = new THREE.Group();
  root.add(conduits);

  paths.forEach((path, index) => {
    const curve = new THREE.CatmullRomCurve3(path.points, false, "catmullrom", 0.38);
    curves.push(curve);
    const outer = new THREE.Mesh(
      new THREE.TubeGeometry(curve, seg(96, quality), 0.062, 8, false),
      index === 0 ? graphite : anodizedMaterial("#232a27", 0.34),
    );
    conduits.add(outer);

    const inner = new THREE.Mesh(
      new THREE.TubeGeometry(curve, seg(96, quality), 0.018, 6, false),
      arcMaterial(path.color, 0.75, 2.2),
    );
    conduits.add(inner);

    // Brass collars along each conduit
    for (let t = 0.14; t <= 0.9; t += 0.19) {
      const point = curve.getPointAt(t);
      const tangent = curve.getTangentAt(t);
      const collar = new THREE.Mesh(
        new THREE.TorusGeometry(0.085, 0.024, 8, seg(28, quality)),
        brass,
      );
      collar.position.copy(point);
      collar.lookAt(point.clone().add(tangent));
      conduits.add(collar);
    }
  });

  // Entry port
  const port = new THREE.Group();
  port.position.copy(entry);
  const portRing = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 10, seg(40, quality)), brass);
  const portCore = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.16, 20), dark);
  portCore.rotation.x = Math.PI / 2;
  port.add(portRing, portCore);
  port.rotation.y = Math.PI / 2;
  port.position.x -= 0.16;
  root.add(port);

  // Junction gates
  const gateRings: Array<{ mesh: THREE.Mesh; base: number; phase: number }> = [];
  [junctionA, ...paths.map((p) => p.junction)].forEach((position, index) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(index === 0 ? 0.21 : 0.26, 0.036, 10, seg(44, quality)),
      index === 0 ? brass : index === 1 ? brass : index === 2 ? boneSoft : verdigris,
    );
    ring.position.copy(position);
    ring.position.z += 0.05;
    root.add(ring);

    const hub = new THREE.Mesh(
      new THREE.OctahedronGeometry(index === 0 ? 0.13 : 0.16, 0),
      index === 0 ? bone : index === 1 ? signal : index === 2 ? brass : bone,
    );
    hub.position.copy(position);
    hub.position.z += 0.05;
    root.add(hub);
    gateRings.push({ mesh: ring, base: 0.2, phase: index * 1.4 });
  });

  // Exit terminals
  [endTop, endMid, endLow].forEach((position, index) => {
    const terminal = new THREE.Group();
    terminal.position.copy(position);
    const socket = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.14, 24),
      anodizedMaterial("#181d1b", 0.3),
    );
    socket.rotation.x = Math.PI / 2;
    const lens = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 18, 14),
      index === 0 ? signal : index === 1 ? bone : verdigris,
    );
    lens.position.z = 0.09;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.022, 8, 34), brass);
    ring.position.z = 0.08;
    terminal.add(socket, lens, ring);
    root.add(terminal);
  });

  // ------------------------------------------------------------------------
  // Stepped timeline along the base
  // ------------------------------------------------------------------------
  const timeline = new THREE.Group();
  timeline.position.set(0.1, -1.68, 0.85);
  root.add(timeline);

  const stepCount = mobile ? 5 : 7;
  const stepMeshes: THREE.Mesh[] = [];
  const stepHeights: number[] = [];
  const stepBars: THREE.Mesh[] = [];
  for (let i = 0; i < stepCount; i += 1) {
    const t = i / (stepCount - 1);
    const height = 0.24 + Math.sin(t * Math.PI) * 0.34;
    stepHeights.push(height);
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, height, 0.34),
      i % 3 === 1 ? dark : graphite,
    );
    const x = (i - (stepCount - 1) / 2) * 0.68;
    step.position.set(x, height / 2, 0);
    timeline.add(step);
    stepMeshes.push(step);

    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.04, 0.3),
      i === 1 || i === stepCount - 2 ? brass : boneSoft,
    );
    cap.position.set(x, height + 0.02, 0);
    timeline.add(cap);

    const marker = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.05), signal);
    marker.position.set(x, height + 0.1, 0.14);
    timeline.add(marker);
    stepBars.push(marker);
  }

  // A scanning prism that climbs the sequence steps.
  const scanner = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), signal);
  timeline.add(scanner);
  const scannerGlow = addGlowSprite(
    timeline,
    "rgba(255,150,90,0.8)",
    "rgba(228,80,31,0.16)",
    1.2,
    [0, 0, 0.2],
    0.7,
  );

  // ------------------------------------------------------------------------
  // Carriers
  // ------------------------------------------------------------------------
  const carrierGeo = new THREE.CapsuleGeometry(0.055, 0.13, 6, 12);
  const carriers: Array<{
    mesh: THREE.Mesh;
    curve: THREE.CatmullRomCurve3;
    offset: number;
    speed: number;
    pathIndex: number;
  }> = [];
  const perPath = mobile ? 3 : 4;

  paths.forEach((path, pathIndex) => {
    for (let k = 0; k < perPath; k += 1) {
      const mesh = new THREE.Mesh(
        carrierGeo,
        pathIndex === 0 ? signal : pathIndex === 1 ? brass : verdigris,
      );
      root.add(mesh);
      carriers.push({
        mesh,
        curve: curves[pathIndex]!,
        offset: (k / perPath + hash(pathIndex, k + 4) * 0.18) % 1,
        speed: 0.16 + pathIndex * 0.025,
        pathIndex,
      });
    }
  });

  // Background concentric routing marks
  const backdrop = new THREE.Group();
  for (let r = 0; r < 3; r += 1) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.35 + r * 0.42, 0.01, 6, seg(100, quality)),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color("#8d8a80"),
        transparent: true,
        opacity: 0.2 - r * 0.045,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    ring.position.z = -1.4;
    backdrop.add(ring);
  }
  root.add(backdrop);

  const amberGlow = addGlowSprite(
    root,
    "rgba(255,170,110,0.4)",
    "rgba(228,80,31,0.12)",
    6.5,
    [0.6, 0.2, -1.6],
    0.5,
  );
  const coolGlow = addGlowSprite(
    root,
    "rgba(120,200,188,0.35)",
    "rgba(46,128,113,0.1)",
    5.2,
    [-1.4, -0.7, -1.4],
    0.5,
  );

  return {
    resize: (width, height) => stage.resize(width, height),
    update: (time, _dt, pointer) => {
      stage.update(time, pointer);

      root.rotation.y = 0.12 + Math.sin(time * 0.12) * 0.09 + pointer.x * 0.13;
      root.rotation.x = 0.02 - pointer.y * 0.05 + Math.sin(time * 0.08) * 0.02;

      gateRings.forEach((gate, index) => {
        const pulse = 1 + Math.sin(time * 2.1 + gate.phase) * 0.14;
        gate.mesh.scale.setScalar(pulse);
        gate.mesh.rotation.z = time * (index % 2 === 0 ? 0.3 : -0.24);
        gate.mesh.rotation.x = Math.sin(time * 0.5 + index) * 0.3;
      });

      carriers.forEach((carrier, index) => {
        const t = (time * carrier.speed + carrier.offset) % 1;
        const point = carrier.curve.getPointAt(t);
        const tangent = carrier.curve.getTangentAt(t);
        carrier.mesh.position.copy(point);
        carrier.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
        const flash = 0.55 + Math.pow(Math.sin(Math.PI * t), 0.5) * 0.7;
        carrier.mesh.scale.set(0.8 * flash, 0.9 * flash, 0.8 * flash);
        // Extra shimmer at the branch gates.
        const endPulse = smoothstep(0.86, 1, t) * (1 - smoothstep(0.96, 1, t));
        const scale = 1 + endPulse * 1.4 + Math.sin(time * 3 + index) * 0.05;
        carrier.mesh.scale.multiplyScalar(scale);
      });

      // Steps rise in sequence.
      stepMeshes.forEach((step, index) => {
        const wave = (time * 0.55 - index * 0.14) % 1;
        const lift = Math.exp(-Math.pow((((wave + 1) % 1) - 0.5) * 4.4, 2));
        const h = stepHeights[index]!;
        step.position.y = 0.12 + h / 2 + lift * 0.07;
        stepBars[index]!.position.y = 0.12 + h + 0.13 + lift * 0.07;
      });

      // Scanner rides the staircase.
      const scanT = (time * 0.22) % 1;
      const scanI = Math.min(stepCount - 1, Math.floor(scanT * stepCount));
      const scanLocal = scanT * stepCount - scanI;
      const x0 = (scanI - (stepCount - 1) / 2) * 0.68;
      const x1 = (Math.min(stepCount - 1, scanI + 1) - (stepCount - 1) / 2) * 0.68;
      const h0 = stepHeights[scanI]!;
      const h1 = stepHeights[Math.min(stepCount - 1, scanI + 1)]!;
      scanner.position.set(x0 + (x1 - x0) * scanLocal, 0.12 + (h0 + (h1 - h0) * scanLocal) + 0.2, 0.18);
      scanner.rotation.y = time * 1.3;
      scanner.scale.setScalar(0.85 + Math.sin(time * 3) * 0.12);
      scannerGlow.position.copy(scanner.position);
      scannerGlow.position.z += 0.12;

      backdrop.rotation.z = time * 0.018;
      amberGlow.material.opacity = 0.46 + Math.sin(time * 0.6) * 0.06;
      coolGlow.material.opacity = 0.44 + Math.sin(time * 0.5 + 1.8) * 0.06;
    },
  };
}
