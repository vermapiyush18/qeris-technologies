import * as THREE from "three";
import {
  PALETTE,
  addGlowSprite,
  anodizedMaterial,
  brassMaterial,
  enamelMaterial,
  frameGeometry,
  frostedMaterial,
  glassMaterial,
  iridescentMaterial,
  plateGeometry,
  signalMaterial,
} from "../scene-kit";
import {
  setupStage,
  smoothstep,
  type ServiceSceneContext,
  type ServiceSceneHandle,
} from "./scene-helpers";

interface PanelRig {
  group: THREE.Group;
  aligned: THREE.Vector3;
  exploded: THREE.Vector3;
  alignedRot: THREE.Euler;
  explodedRot: THREE.Euler;
  delay: number;
}

function framedBase(
  width: number,
  height: number,
  radius: number,
  opts: { frameMat: THREE.Material; baseMat?: THREE.Material; depth?: number },
): THREE.Group {
  const group = new THREE.Group();
  const base = new THREE.Mesh(
    plateGeometry(width, height, radius, opts.depth ?? 0.07),
    opts.baseMat ?? anodizedMaterial("#161b19", 0.36),
  );
  group.add(base);

  const frame = new THREE.Mesh(
    frameGeometry(width + 0.07, height + 0.07, radius + 0.03, width - 0.015, height - 0.015, radius, 0.095),
    opts.frameMat,
  );
  group.add(frame);

  // Subtle glass sheen floating just above the content.
  const sheen = new THREE.Mesh(
    plateGeometry(width - 0.04, height - 0.04, radius, 0.012),
    glassMaterial("#d8e2dd", 0.1),
  );
  sheen.position.z = 0.075;
  group.add(sheen);
  return group;
}

function addPlate(
  parent: THREE.Group,
  width: number,
  height: number,
  x: number,
  y: number,
  z: number,
  radius: number,
  material: THREE.Material,
): THREE.Mesh {
  const mesh = new THREE.Mesh(plateGeometry(width, height, radius, 0.032, 0.008), material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

/**
 * THE RESPONSIVE FRAME
 * Bone-enamel interface panels, graphite rails and glass viewports slide
 * from an exploded stack into a measured responsive grid around a
 * vermilion alignment cursor.
 */
export function buildDigitalStructureScene(ctx: ServiceSceneContext): ServiceSceneHandle {
  const { scene } = ctx;
  const root = new THREE.Group();
  scene.add(root);

  const stage = setupStage(ctx, {
    camera: [0, 1.15, 10.6],
    look: [0, 0.02, 0],
    fov: 34,
    mobileFov: 42,
    fog: 0.024,
    floorY: -2.35,
  });

  root.rotation.set(0.05, -0.14, 0);

  const bone = enamelMaterial(PALETTE.ivory, 0.16);
  const boneSoft = enamelMaterial(PALETTE.bone, 0.26);
  const brass = brassMaterial(0.26);
  const graphite = anodizedMaterial("#202624", 0.32);
  const signal = signalMaterial(PALETTE.signal, 2.5);
  const verdigris = signalMaterial(PALETTE.verdigrisBright, 1.8);
  const frost = frostedMaterial("#b8c4be", 0.34, 0.3);
  const irid = iridescentMaterial("#eef0e8");

  // ------------------------------------------------------------------------
  // Layout grid backdrop (hairlines + registration marks)
  // ------------------------------------------------------------------------
  const gridPositions: number[] = [];
  for (let i = -5; i <= 5; i += 1) {
    const x = i * 0.62;
    gridPositions.push(x, -2.4, -0.7, x, 2.4, -0.7);
  }
  for (let j = -4; j <= 4; j += 1) {
    const y = j * 0.56;
    gridPositions.push(-3.2, y, -0.7, 3.2, y, -0.7);
  }
  const gridGeo = new THREE.BufferGeometry();
  gridGeo.setAttribute("position", new THREE.Float32BufferAttribute(gridPositions, 3));
  const grid = new THREE.LineSegments(
    gridGeo,
    new THREE.LineBasicMaterial({
      color: new THREE.Color("#8e948c"),
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  root.add(grid);

  const gridDots = new THREE.Group();
  for (let ix = -4; ix <= 4; ix += 1) {
    for (let iy = -3; iy <= 3; iy += 1) {
      if ((ix + iy) % 2 !== 0) continue;
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.014, 6, 5),
        new THREE.MeshBasicMaterial({ color: new THREE.Color("#c9c3b5"), transparent: true, opacity: 0.32 }),
      );
      dot.position.set(ix * 0.78, iy * 0.74, -0.68);
      gridDots.add(dot);
    }
  }
  root.add(gridDots);

  const rigs: PanelRig[] = [];

  // ------------------------------------------------------------------------
  // Panel 1 — desktop page composition
  // ------------------------------------------------------------------------
  const page = framedBase(2.74, 1.86, 0.13, { frameMat: brass });
  page.position.set(0, 0, 0.08);

  // Header bar
  addPlate(page, 2.38, 0.17, 0, 0.7, 0.068, 0.05, bone);
  const brandDot = addPlate(page, 0.11, 0.11, -1.06, 0.7, 0.09, 0.03, signal);
  brandDot.rotation.z = Math.PI / 4;
  addPlate(page, 0.34, 0.05, 0.94, 0.7, 0.088, 0.02, graphite);

  // Hero glass viewport with iridescent chip
  addPlate(page, 1.16, 0.8, -0.56, -0.03, 0.07, 0.07, frost);
  const heroChip = addPlate(page, 0.5, 0.34, -0.72, -0.05, 0.1, 0.05, irid);
  heroChip.rotation.z = 0.16;
  addPlate(page, 0.22, 0.22, -0.18, 0.18, 0.105, 0.05, signal);
  addPlate(page, 0.6, 0.05, -0.5, -0.29, 0.1, 0.02, boneSoft);
  addPlate(page, 0.4, 0.05, -0.6, -0.38, 0.1, 0.02, graphite);

  // Right editorial column
  addPlate(page, 0.9, 0.13, 0.56, 0.34, 0.078, 0.04, bone);
  addPlate(page, 0.78, 0.06, 0.5, 0.16, 0.078, 0.025, graphite);
  addPlate(page, 0.68, 0.06, 0.45, 0.04, 0.078, 0.025, graphite);
  addPlate(page, 0.74, 0.06, 0.48, -0.08, 0.078, 0.025, graphite);
  addPlate(page, 0.48, 0.15, 0.35, -0.3, 0.085, 0.045, brass);

  // Bottom row of three content cards
  [-0.74, 0, 0.74].forEach((x, index) => {
    const card = addPlate(
      page,
      0.64,
      0.34,
      x,
      -0.63,
      0.076,
      0.05,
      index === 1 ? irid : index === 0 ? boneSoft : graphite,
    );
    card.scale.setScalar(0.96);
  });

  const pageRig: PanelRig = {
    group: page,
    aligned: new THREE.Vector3(-0.88, 0.36, 0.28),
    exploded: new THREE.Vector3(-1.55, 0.95, -0.85),
    alignedRot: new THREE.Euler(-0.03, 0.16, 0),
    explodedRot: new THREE.Euler(-0.16, 0.42, -0.1),
    delay: 0.04,
  };
  rigs.push(pageRig);

  // ------------------------------------------------------------------------
  // Panel 2 — tall mobile frame
  // ------------------------------------------------------------------------
  const mobileFrame = framedBase(0.82, 1.62, 0.15, { frameMat: boneSoft });
  mobileFrame.position.set(0, 0, 0.1);

  addPlate(mobileFrame, 0.5, 0.45, 0, 0.47, 0.062, 0.05, frost);
  addPlate(mobileFrame, 0.38, 0.16, 0, 0.47, 0.084, 0.04, irid);
  addPlate(mobileFrame, 0.58, 0.08, 0, 0.16, 0.062, 0.03, bone);
  addPlate(mobileFrame, 0.46, 0.06, -0.06, 0.02, 0.062, 0.02, graphite);
  addPlate(mobileFrame, 0.54, 0.06, 0, -0.1, 0.062, 0.02, graphite);
  addPlate(mobileFrame, 0.36, 0.14, -0.1, -0.33, 0.07, 0.04, signal);
  addPlate(mobileFrame, 0.16, 0.14, 0.24, -0.33, 0.07, 0.04, graphite);
  addPlate(mobileFrame, 0.28, 0.05, 0, 0.72, 0.06, 0.02, graphite);

  const mobileRig: PanelRig = {
    group: mobileFrame,
    aligned: new THREE.Vector3(1.34, 0.18, 0.66),
    exploded: new THREE.Vector3(2.25, 0.78, 1.35),
    alignedRot: new THREE.Euler(0.02, -0.22, 0.015),
    explodedRot: new THREE.Euler(0.1, -0.55, 0.15),
    delay: 0.12,
  };
  rigs.push(mobileRig);

  // ------------------------------------------------------------------------
  // Panel 3 — floating detail card
  // ------------------------------------------------------------------------
  const detail = framedBase(1.16, 0.68, 0.1, { frameMat: brass });
  addPlate(detail, 0.14, 0.4, -0.4, 0, 0.062, 0.04, signal);
  addPlate(detail, 0.5, 0.09, 0.04, 0.14, 0.062, 0.03, bone);
  addPlate(detail, 0.42, 0.055, 0, 0.0, 0.062, 0.02, graphite);
  addPlate(detail, 0.5, 0.055, 0.04, -0.1, 0.062, 0.02, graphite);
  addPlate(detail, 0.26, 0.1, -0.3, -0.22, 0.066, 0.035, verdigris);

  const detailRig: PanelRig = {
    group: detail,
    aligned: new THREE.Vector3(1.1, -0.96, 0.56),
    exploded: new THREE.Vector3(1.9, -1.6, -0.15),
    alignedRot: new THREE.Euler(0.04, -0.12, -0.02),
    explodedRot: new THREE.Euler(-0.1, 0.28, -0.12),
    delay: 0.2,
  };
  rigs.push(detailRig);

  // ------------------------------------------------------------------------
  // Panel 4 — wide toolbar strip
  // ------------------------------------------------------------------------
  const strip = framedBase(1.98, 0.44, 0.09, { frameMat: boneSoft });
  addPlate(strip, 0.24, 0.24, -0.73, 0, 0.06, 0.05, bone);
  addPlate(strip, 0.24, 0.24, -0.4, 0, 0.06, 0.05, graphite);
  addPlate(strip, 0.24, 0.24, -0.07, 0, 0.06, 0.05, signal);
  addPlate(strip, 0.24, 0.24, 0.26, 0, 0.06, 0.05, boneSoft);
  addPlate(strip, 0.24, 0.24, 0.59, 0, 0.06, 0.05, verdigris);
  addPlate(strip, 0.24, 0.24, 0.82, 0, 0.06, 0.05, graphite).scale.set(0.42, 0.24, 1);

  const stripRig: PanelRig = {
    group: strip,
    aligned: new THREE.Vector3(-0.86, -1.06, 0.72),
    exploded: new THREE.Vector3(-1.5, -1.7, 0.1),
    alignedRot: new THREE.Euler(-0.02, 0.1, 0),
    explodedRot: new THREE.Euler(0.14, 0.34, 0.08),
    delay: 0.28,
  };
  rigs.push(stripRig);

  rigs.forEach((rig) => root.add(rig.group));

  // ------------------------------------------------------------------------
  // Alignment cursor
  // ------------------------------------------------------------------------
  const cursor = new THREE.Group();
  const cursorMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(PALETTE.signalBright),
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const cLineV = new THREE.Mesh(new THREE.BoxGeometry(0.014, 4.8, 0.014), cursorMat);
  const cLineH = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.014, 0.014), cursorMat);
  cursor.add(cLineV, cLineH);

  const bracketMat = new THREE.MeshStandardMaterial({
    color: "#1a0b05",
    emissive: new THREE.Color(PALETTE.signal),
    emissiveIntensity: 2.3,
    roughness: 0.35,
  });
  const bracketGeo = new THREE.BoxGeometry(0.28, 0.02, 0.02);
  const brackets = new THREE.Group();
  const bOffsets: Array<[number, number, number]> = [
    [-0.36, 0.36, 0],
    [0.36, 0.36, Math.PI / 2],
    [0.36, -0.36, Math.PI],
    [-0.36, -0.36, -Math.PI / 2],
  ];
  bOffsets.forEach(([x, y, rot]) => {
    const arm = new THREE.Mesh(bracketGeo, bracketMat);
    arm.position.set(x, y, 0);
    arm.rotation.z = rot;
    brackets.add(arm);
    const arm2 = new THREE.Mesh(bracketGeo, bracketMat);
    arm2.position.set(x, y, 0);
    arm2.rotation.z = rot + Math.PI / 2;
    brackets.add(arm2);
  });
  cursor.add(brackets);

  const cursorGlow = addGlowSprite(
    cursor,
    "rgba(255,140,84,0.8)",
    "rgba(228,80,31,0.2)",
    1.1,
    [0, 0, 0.02],
    0.7,
  );
  cursor.position.z = 1.05;
  root.add(cursor);

  // Dimension markers along the page frame
  const dimMat = new THREE.MeshStandardMaterial({
    color: "#b6b0a2",
    roughness: 0.4,
    metalness: 0.5,
  });
  for (let i = 0; i < 2; i += 1) {
    const rule = new THREE.Mesh(new THREE.BoxGeometry(0.012, 2.56, 0.012), dimMat);
    rule.position.set(i === 0 ? -2.34 : 2.06, 0.18, -0.1);
    root.add(rule);
  }

  return {
    resize: (width, height) => stage.resize(width, height),
    update: (time, _dt, pointer) => {
      stage.update(time, pointer);

      root.rotation.y = -0.14 + Math.sin(time * 0.1) * 0.06 + pointer.x * 0.1;
      root.rotation.x = 0.05 - pointer.y * 0.04 + Math.sin(time * 0.08 + 0.5) * 0.015;

      const cycle = (time % 12) / 12;
      const alignedAll =
        smoothstep(0.1, 0.42, cycle) * (1 - smoothstep(0.84, 0.99, cycle));

      rigs.forEach((rig, index) => {
        const local = smoothstep(rig.delay, 0.42 + rig.delay, cycle) *
          (1 - smoothstep(0.86, 0.995, cycle + rig.delay * 0.2));
        const settle = Math.max(0, Math.min(1, local));
        const float = Math.sin(time * 0.6 + index * 1.4) * 0.03;
        rig.group.position.lerpVectors(rig.exploded, rig.aligned, settle);
        rig.group.position.y += float * settle;
        rig.group.position.z += Math.sin(time * 0.5 + index) * 0.02;
        rig.group.rotation.set(
          rig.explodedRot.x + (rig.alignedRot.x - rig.explodedRot.x) * settle,
          rig.explodedRot.y + (rig.alignedRot.y - rig.explodedRot.y) * settle,
          rig.explodedRot.z +
            (rig.alignedRot.z - rig.explodedRot.z) * settle +
            Math.sin(time * 0.42 + index * 1.2) * 0.014,
        );
      });

      // Cursor sweeps the layout and tightens on alignment.
      const cx = Math.cos(time * 0.5) * 1.55 + Math.sin(time * 0.21) * 0.3;
      const cy = Math.sin(time * 0.72) * 0.95;
      cursor.position.x = cx;
      cursor.position.y = cy;
      cursor.rotation.z = Math.sin(time * 0.25) * 0.04;
      const snap = 1 + Math.sin(time * 2.2) * 0.06;
      brackets.scale.setScalar(snap * (0.86 + alignedAll * 0.16));
      (cursorGlow.material as THREE.SpriteMaterial).opacity = 0.45 + alignedAll * 0.3;
      cursorMat.opacity = 0.38 + alignedAll * 0.28;

      grid.position.z = Math.sin(time * 0.3) * 0.03;
      gridDots.rotation.z = time * 0.01;
    },
  };
}
