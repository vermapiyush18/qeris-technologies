import * as THREE from "three";
import {
  PALETTE,
  addGlowSprite,
  anodizedMaterial,
  brassMaterial,
  enamelMaterial,
  plateGeometry,
  signalMaterial,
  tickRing,
} from "../scene-kit";
import {
  hash,
  seg,
  setupStage,
  smoothstep,
  type ServiceSceneContext,
  type ServiceSceneHandle,
} from "./scene-helpers";

interface ModuleRig {
  group: THREE.Group;
  aligned: THREE.Vector3;
  exploded: THREE.Vector3;
  alignedRot: THREE.Euler;
  explodedRot: THREE.Euler;
  delay: number;
}

/**
 * THE COMPONENT LATTICE
 * Machined graphite and bone-enamel modules assemble into a single
 * engineered stack, each block snapping onto brass couplings and a
 * verdigris-lit seam grid.
 */
export function buildSystemModulesScene(ctx: ServiceSceneContext): ServiceSceneHandle {
  const { scene, quality } = ctx;
  const mobile = quality.mobile;
  const root = new THREE.Group();
  scene.add(root);

  const stage = setupStage(ctx, {
    camera: [0.1, 1.45, 10.9],
    look: [0, 0.02, 0],
    fov: 34,
    mobileFov: 43,
    fog: 0.025,
    floorY: -2.4,
  });

  root.rotation.set(0.06, -0.34, 0);

  const bone = enamelMaterial(PALETTE.ivory, 0.18);
  const boneSoft = enamelMaterial(PALETTE.bone, 0.26);
  const graphite = anodizedMaterial("#1e2422", 0.32);
  const dark = anodizedMaterial("#111513", 0.4);
  const brass = brassMaterial(0.25);
  const steel = new THREE.MeshPhysicalMaterial({
    color: PALETTE.silver,
    metalness: 1,
    roughness: 0.3,
    envMapIntensity: 1.3,
  });
  const verdigris = signalMaterial(PALETTE.verdigrisBright, 2.0);

  const rigs: ModuleRig[] = [];
  const screwGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.03, 10);

  const addModule = (opts: {
    width: number;
    height: number;
    depth: number;
    aligned: [number, number, number];
    material: THREE.Material;
    face?: THREE.Material;
    accent?: THREE.Material;
    delay: number;
    explode?: [number, number, number];
  }): ModuleRig => {
    const group = new THREE.Group();

    const body = new THREE.Mesh(
      plateGeometry(opts.width, opts.height, 0.08, opts.depth, 0.03, seg(10, quality)),
      opts.material,
    );
    group.add(body);

    // Front face insert for a layered machined look.
    if (opts.face) {
      const face = new THREE.Mesh(
        plateGeometry(opts.width - 0.16, opts.height - 0.16, 0.055, 0.035, 0.01),
        opts.face,
      );
      face.position.z = opts.depth / 2 + 0.02;
      group.add(face);
    }

    // Corner bushings / screws on the front.
    const corners: Array<[number, number]> = [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ];
    corners.forEach(([sx, sy]) => {
      const screw = new THREE.Mesh(screwGeo, opts.accent ?? brass);
      screw.rotation.x = Math.PI / 2;
      screw.position.set(
        sx * (opts.width / 2 - 0.11),
        sy * (opts.height / 2 - 0.11),
        opts.depth / 2 + 0.04,
      );
      group.add(screw);
    });

    // Side cooling fins.
    for (let f = 0; f < 3; f += 1) {
      const fin = new THREE.Mesh(
        new THREE.BoxGeometry(0.02, opts.height * 0.5, 0.02),
        opts.accent ?? brass,
      );
      fin.position.set(opts.width / 2 + 0.012, 0, -0.1 + f * 0.1);
      group.add(fin);
    }

    const aligned = new THREE.Vector3(...opts.aligned);
    const dir = aligned.clone().normalize();
    if (dir.lengthSq() < 0.001) dir.set(hash(rigs.length, 3) - 0.5, hash(rigs.length, 4) - 0.5, 1);
    const exploded =
      new THREE.Vector3(...(opts.explode ?? [dir.x * 1.9, dir.y * 1.6, dir.z * 2 + 1.35]));
    const alignedRot = new THREE.Euler(0, 0, 0);
    const explodedRot = new THREE.Euler(
      (hash(rigs.length, 5) - 0.5) * 0.9,
      (hash(rigs.length, 6) - 0.5) * 1.1,
      (hash(rigs.length, 7) - 0.5) * 0.7,
    );

    root.add(group);
    const rig: ModuleRig = {
      group,
      aligned,
      exploded,
      alignedRot,
      explodedRot,
      delay: opts.delay,
    };
    rigs.push(rig);
    return rig;
  };

  // Main layer — 3 × 2 machined chassis blocks.
  const cols = [-1.52, 0, 1.52];
  const rows = [0.82, -0.82];
  rows.forEach((y, r) => {
    cols.forEach((x, c) => {
      const index = r * 3 + c;
      const style = (r + c) % 3;
      addModule({
        width: 1.34,
        height: 0.72,
        depth: 0.56,
        aligned: [x, y, 0],
        material: style === 0 ? graphite : style === 1 ? dark : graphite,
        face: style === 0 ? boneSoft : style === 1 ? graphite : bone,
        accent: style === 2 ? verdigris : brass,
        delay: 0.04 + index * 0.045,
        explode: [x * 2.1 + (c - 1) * 0.5, y * 2.2 + (r === 0 ? 0.4 : -0.5), 1.5 + index * 0.16],
      });
    });
  });

  // Rear layer — three structural slabs offset in depth.
  addModule({
    width: 1.16,
    height: 0.64,
    depth: 0.48,
    aligned: [-0.82, 0.98, -0.98],
    material: dark,
    face: graphite,
    delay: 0.3,
    explode: [-1.6, 2.1, -2.2],
  });
  addModule({
    width: 1.16,
    height: 0.64,
    depth: 0.48,
    aligned: [0.82, -0.02, -0.98],
    material: graphite,
    face: boneSoft,
    delay: 0.36,
    explode: [1.9, 0.3, -2.4],
  });
  addModule({
    width: 1.16,
    height: 0.64,
    depth: 0.48,
    aligned: [-0.82, -1.02, -0.98],
    material: dark,
    face: graphite,
    delay: 0.42,
    explode: [-2.0, -2.0, -2.0],
  });

  // Front layer — small precision interface chips.
  addModule({
    width: 0.74,
    height: 0.44,
    depth: 0.28,
    aligned: [-1.48, 0.0, 0.72],
    material: anodizedMaterial("#252b28", 0.28),
    face: bone,
    delay: 0.48,
    explode: [-2.4, 0.4, 2.4],
  });
  addModule({
    width: 0.74,
    height: 0.44,
    depth: 0.28,
    aligned: [1.48, 0.0, 0.72],
    material: anodizedMaterial("#252b28", 0.28),
    face: graphite,
    accent: verdigris,
    delay: 0.54,
    explode: [2.5, -0.3, 2.2],
  });

  // Signal seams that light when the lattice snaps together.
  const seamMat = new THREE.MeshStandardMaterial({
    color: "#0a0c0b",
    emissive: new THREE.Color(PALETTE.signal),
    emissiveIntensity: 2.4,
    transparent: true,
    opacity: 0.9,
    roughness: 0.4,
  });
  const seams: THREE.Mesh[] = [];
  const hSeam = new THREE.Mesh(new THREE.BoxGeometry(4.16, 0.03, 0.05), seamMat);
  hSeam.position.set(0, 0, 0.4);
  root.add(hSeam);
  seams.push(hSeam);
  for (const x of [-0.78, 0.78]) {
    const vSeam = new THREE.Mesh(new THREE.BoxGeometry(0.03, 2.36, 0.05), seamMat);
    vSeam.position.set(x, 0, 0.4);
    root.add(vSeam);
    seams.push(vSeam);
  }
  for (const x of [-2.16, 2.16]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.5, 0.08), brass);
    rail.position.set(x, 0, -0.15);
    root.add(rail);
  }

  // Brass coupling bushings at key intersections.
  const couplingGeo = new THREE.TorusGeometry(0.11, 0.032, 10, seg(36, quality));
  for (const x of [-0.78, 0.78]) {
    for (const y of [-0.82, 0, 0.82]) {
      const coupling = new THREE.Mesh(couplingGeo, brass);
      coupling.position.set(x, y, 0.44);
      root.add(coupling);
    }
  }

  // Connective rods linking rear layer to chassis.
  for (let i = 0; i < 3; i += 1) {
    const rod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 0.86, 12),
      steel,
    );
    rod.rotation.x = Math.PI / 2;
    rod.position.set(i === 0 ? -0.82 : i === 1 ? 0.82 : -0.82, i === 0 ? 0.98 : i === 1 ? -0.02 : -1.02, -0.36);
    root.add(rod);
  }

  // Slow instrument ring behind the lattice.
  const backRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.72, 0.02, 8, seg(120, quality)),
    brass,
  );
  backRing.position.z = -1.85;
  root.add(backRing);
  const backTicks = tickRing(2.72, mobile ? 40 : 60, 0.1, 0.02, steel, 5, 1.6);
  backTicks.position.z = -1.85;
  root.add(backTicks);

  // Snap flash at the moment the lattice locks.
  const flash = addGlowSprite(
    root,
    "rgba(255,164,104,0.75)",
    "rgba(228,80,31,0.18)",
    5.6,
    [0, 0, 0.25],
    0.18,
  );
  const coolFlash = addGlowSprite(
    root,
    "rgba(130,205,190,0.5)",
    "rgba(46,128,113,0.1)",
    6.4,
    [0, -0.1, 0.1],
    0.2,
  );

  const cycleLength = 14;

  return {
    resize: (width, height) => stage.resize(width, height),
    update: (time, _dt, pointer) => {
      stage.update(time, pointer);

      const cycle = (time % cycleLength) / cycleLength;
      const assemble =
        smoothstep(0.06, 0.46, cycle) * (1 - smoothstep(0.84, 0.99, cycle));
      const snap =
        Math.exp(-Math.pow((cycle - 0.46) * 24, 2)) +
        Math.exp(-Math.pow((cycle - 0.9) * 24, 2)) * 0.6;

      root.rotation.y =
        -0.34 + Math.sin(time * 0.1) * 0.12 + pointer.x * 0.14;
      root.rotation.x =
        0.06 - pointer.y * 0.05 + Math.sin(time * 0.08 + 0.4) * 0.02;

      rigs.forEach((rig, index) => {
        const local =
          smoothstep(rig.delay, 0.44 + rig.delay * 0.45, cycle) *
          (1 - smoothstep(0.86, 0.995, cycle + rig.delay * 0.15));
        const a = Math.max(0, Math.min(1, local));
        rig.group.position.lerpVectors(rig.exploded, rig.aligned, a);
        rig.group.position.y += Math.sin(time * 0.55 + index * 1.2) * 0.022 * a;
        rig.group.rotation.set(
          rig.explodedRot.x * (1 - a) + Math.sin(time * 0.3 + index) * 0.006 * a,
          rig.explodedRot.y * (1 - a) + Math.sin(time * 0.26 + index * 1.4) * 0.008 * a,
          rig.explodedRot.z * (1 - a),
        );
        const zoom = 1 + snap * 0.018;
        rig.group.scale.setScalar(zoom);
      });

      seams.forEach((seam, index) => {
        const breathe = 0.55 + 0.45 * Math.sin(time * 1.5 + index * 1.1);
        const material = seam.material as THREE.MeshStandardMaterial;
        material.emissiveIntensity = 1.4 + assemble * (1.5 + breathe * 0.9) + snap * 2.2;
      });

      backRing.rotation.z = time * 0.035;
      backTicks.rotation.z = -time * 0.06;
      flash.material.opacity = 0.12 + assemble * 0.16 + snap * 0.34;
      coolFlash.material.opacity = 0.14 + assemble * 0.14;
      flash.scale.setScalar(5.2 + snap * 1.2);
    },
  };
}
