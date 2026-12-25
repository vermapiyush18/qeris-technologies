import * as THREE from "three";
import {
  PALETTE,
  addGlowSprite,
  anodizedMaterial,
  arcMaterial,
  brassMaterial,
  enamelMaterial,
  glassMaterial,
  plateGeometry,
  signalMaterial,
} from "../scene-kit";
import {
  TAU,
  hash,
  seg,
  setupStage,
  smoothstep,
  type ServiceSceneContext,
  type ServiceSceneHandle,
} from "./scene-helpers";

/**
 * POCKET INSTRUMENTS
 * Two slender device slabs hover in tandem while modular interface tiles
 * migrate between them along brass signal arcs.
 */
export function buildMobileInterfaceScene(ctx: ServiceSceneContext): ServiceSceneHandle {
  const { scene, quality } = ctx;
  const mobile = quality.mobile;
  const root = new THREE.Group();
  scene.add(root);

  const stage = setupStage(ctx, {
    camera: [0, 1.35, 10.7],
    look: [0, 0, 0],
    fov: 34,
    mobileFov: 42,
    fog: 0.026,
    floorY: -2.3,
  });

  root.rotation.set(0.02, 0.28, 0);

  const bone = enamelMaterial(PALETTE.ivory, 0.16);
  const boneSoft = enamelMaterial(PALETTE.bone, 0.24);
  const brass = brassMaterial(0.25);
  const graphite = anodizedMaterial("#1c2220", 0.32);
  const dark = anodizedMaterial("#101412", 0.38);
  const signal = signalMaterial(PALETTE.signal, 2.6);
  const verdigris = signalMaterial(PALETTE.verdigrisBright, 1.9);
  const glass = glassMaterial("#cfe0da", 0.28);
  const frost = new THREE.MeshPhysicalMaterial({
    color: "#aab8b2",
    metalness: 0.08,
    roughness: 0.3,
    transparent: true,
    opacity: 0.24,
    clearcoat: 0.8,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  interface DeviceRig {
    group: THREE.Group;
    screenTiles: THREE.Mesh[];
    baseY: number;
    side: number;
  }
  const devices: DeviceRig[] = [];

  const buildDevice = (side: number): DeviceRig => {
    const group = new THREE.Group();
    const w = 1.16;
    const h = 2.38;
    const r = 0.2;

    const shell = new THREE.Mesh(
      plateGeometry(w, h, r, 0.15, 0.02, seg(14, quality)),
      anodizedMaterial(side < 0 ? "#1d2321" : "#171c1a", 0.28),
    );
    group.add(shell);

    // Outer bevel highlight ring built from a frame plate.
    const rim = new THREE.Mesh(
      plateGeometry(w + 0.05, h + 0.05, r + 0.025, 0.04, 0.01),
      side < 0 ? brass : enamelMaterial(PALETTE.silver, 0.25),
    );
    rim.position.z = -0.055;
    group.add(rim);

    const screen = new THREE.Mesh(
      plateGeometry(w - 0.12, h - 0.16, 0.15, 0.02, 0.006),
      dark,
    );
    screen.position.z = 0.093;
    group.add(screen);

    // Glass cover over the display.
    const cover = new THREE.Mesh(
      plateGeometry(w - 0.1, h - 0.14, 0.16, 0.012),
      glass,
    );
    cover.position.z = 0.115;
    group.add(cover);

    // Speaker pill / island
    const island = new THREE.Mesh(
      plateGeometry(0.34, 0.08, 0.04, 0.02, 0.006),
      graphite,
    );
    island.position.set(0, h / 2 - 0.22, 0.125);
    group.add(island);

    // Interface tiles on the display.
    const tiles: THREE.Mesh[] = [];
    const tileDefs: Array<[number, number, number, number, number, THREE.Material]> = [
      [-0.28, 0.74, 0.36, 0.4, 0.05, frost],
      [0.1, 0.74, 0.3, 0.4, 0.05, side < 0 ? signal : verdigris],
      [-0.16, 0.28, 0.6, 0.16, 0.04, bone],
      [0, 0.08, 0.56, 0.1, 0.03, graphite],
      [-0.08, -0.1, 0.5, 0.1, 0.03, graphite],
      [-0.16, -0.38, 0.42, 0.24, 0.05, boneSoft],
      [0.16, -0.72, 0.4, 0.18, 0.05, side < 0 ? verdigris : signal],
    ];
    tileDefs.forEach(([x, y, tw, th, tr, mat]) => {
      const tile = new THREE.Mesh(plateGeometry(tw, th, tr, 0.026, 0.008), mat);
      tile.position.set(x, y, 0.135);
      group.add(tile);
      tiles.push(tile);
    });

    // Side buttons
    for (let i = 0; i < 2; i += 1) {
      const button = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.24, 0.06), brass);
      button.position.set(w / 2 + 0.018, 0.36 - i * 0.34, 0);
      group.add(button);
    }

    root.add(group);
    return { group, screenTiles: tiles, baseY: 0, side };
  };

  const left = buildDevice(-1);
  const right = buildDevice(1);
  devices.push(left, right);

  left.group.position.set(-1.42, 0.04, 0.25);
  left.group.rotation.set(0.05, 0.32, 0.06);
  right.group.position.set(1.34, -0.02, -0.15);
  right.group.rotation.set(-0.03, -0.28, -0.05);

  // ------------------------------------------------------------------------
  // Migrating modular tiles (the shared responsive components)
  // ------------------------------------------------------------------------
  const tileMats: THREE.Material[] = [
    bone,
    brass,
    signal,
    verdigris,
    graphite,
    enamelMaterial(PALETTE.silver, 0.22),
  ];
  const flyingCount = mobile ? 10 : 16;
  const flying: Array<{
    mesh: THREE.Mesh;
    offset: number;
    speed: number;
    lane: number;
    size: number;
  }> = [];

  for (let i = 0; i < flyingCount; i += 1) {
    const w = 0.22 + hash(i, 2) * 0.16;
    const h = 0.2 + hash(i, 3) * 0.2;
    const mesh = new THREE.Mesh(
      plateGeometry(w, h, 0.05, 0.045, 0.012),
      tileMats[i % tileMats.length]!,
    );
    root.add(mesh);
    flying.push({
      mesh,
      offset: hash(i, 5),
      speed: 0.18 + hash(i, 6) * 0.12,
      lane: (hash(i, 7) - 0.5) * 2,
      size: 1,
    });
  }

  // Brass signal arcs linking both devices.
  const arcs = new THREE.Group();
  for (let a = 0; a < 3; a += 1) {
    const curve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-1.15, 0.85 - a * 0.72, 0.2),
        new THREE.Vector3(-0.3, 1.25 - a * 0.86, 1.05 + a * 0.16),
        new THREE.Vector3(0.55, 0.9 - a * 0.78, 0.9 - a * 0.12),
        new THREE.Vector3(1.1, 0.55 - a * 0.68, 0.05),
      ],
      false,
      "catmullrom",
      0.45,
    );
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, seg(64, quality), 0.012, 6, false),
      arcMaterial(a === 1 ? PALETTE.signal : PALETTE.brassBright, 0.55, 1.3),
    );
    arcs.add(tube);
  }
  root.add(arcs);

  // Carrier beacons that travel the arcs.
  const carriers: Array<{ mesh: THREE.Mesh; curve: THREE.CatmullRomCurve3; offset: number }> = [];
  for (let c = 0; c < (mobile ? 4 : 6); c += 1) {
    const y0 = 0.8 - (c % 3) * 0.68;
    const curve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-1.15, y0, 0.22),
        new THREE.Vector3(-0.3, 1.2 - (c % 3) * 0.84, 1.04 + (c % 3) * 0.14),
        new THREE.Vector3(0.55, 0.86 - (c % 3) * 0.76, 0.86 - (c % 3) * 0.12),
        new THREE.Vector3(1.1, 0.5 - (c % 3) * 0.66, 0.08),
      ],
      false,
      "catmullrom",
      0.45,
    );
    const mesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.075, 0),
      c % 2 === 0 ? signal : verdigris,
    );
    root.add(mesh);
    carriers.push({ mesh, curve, offset: hash(c, 8) });
  }

  // Ambient halo behind the device pair.
  const halo = addGlowSprite(
    root,
    "rgba(255,170,110,0.42)",
    "rgba(228,80,31,0.12)",
    6.4,
    [0, 0.1, -1.6],
    0.55,
  );
  const coolHalo = addGlowSprite(
    root,
    "rgba(140,200,188,0.3)",
    "rgba(46,128,113,0.1)",
    5.0,
    [-1.4, -0.4, -1.4],
    0.5,
  );

  // A slow ring orbiting both devices.
  const orbit = new THREE.Mesh(
    new THREE.TorusGeometry(2.62, 0.014, 6, seg(96, quality), 1.5),
    arcMaterial(PALETTE.verdigrisBright, 0.7, 1.6),
  );
  orbit.rotation.set(1.18, 0.02, 0.5);
  root.add(orbit);

  return {
    resize: (width, height) => stage.resize(width, height),
    update: (time, _dt, pointer) => {
      stage.update(time, pointer);

      root.rotation.y = 0.28 + Math.sin(time * 0.1) * 0.1 + pointer.x * 0.13;
      root.rotation.x = 0.02 - pointer.y * 0.05 + Math.sin(time * 0.09) * 0.02;

      devices.forEach((device, index) => {
        const dir = index === 0 ? 1 : -1;
        device.group.position.y =
          device.baseY + Math.sin(time * 0.52 + index * 2.1) * 0.16;
        device.group.position.z += Math.sin(time * 0.35 + index) * 0.001;
        device.group.rotation.z += Math.sin(time * 0.4 + index * 1.7) * 0.0006;
        device.screenTiles.forEach((tile, ti) => {
          const pulse = 1 + Math.sin(time * 1.3 + ti * 0.9 + index * 2) * 0.045;
          tile.scale.setScalar(pulse);
        });
        device.group.rotation.y = (index === 0 ? 0.32 : -0.28) + Math.sin(time * 0.3 + dir) * 0.06;
      });

      flying.forEach((item, index) => {
        const t = (time * item.speed + item.offset) % 1;
        // Tile travels from left device to right device with a gentle arc.
        const x = -1.35 + t * 2.7;
        const arcLift = Math.sin(Math.PI * t);
        const y = item.lane * 0.85 + arcLift * 1.05 + Math.sin(time * 0.6 + index) * 0.06;
        const z = 0.85 + arcLift * 0.85 + Math.cos(index * 1.7) * 0.22;
        item.mesh.position.set(x, y, z);
        item.mesh.rotation.set(
          Math.sin(time * 0.7 + index) * 0.4,
          t * TAU + index,
          Math.sin(time * 0.5 + index * 2) * 0.35,
        );
        const edgeFade = smoothstep(0, 0.12, t) * (1 - smoothstep(0.88, 1, t));
        item.mesh.scale.setScalar(0.25 + edgeFade * 0.85);
      });

      carriers.forEach((carrier, index) => {
        const t = 1 - ((time * 0.16 + carrier.offset) % 1);
        const point = carrier.curve.getPointAt(t);
        carrier.mesh.position.copy(point);
        carrier.mesh.rotation.y = time * 0.8 + index;
        carrier.mesh.rotation.x = time * 0.6;
        carrier.mesh.scale.setScalar(0.75 + Math.sin(time * 2 + index) * 0.18);
      });

      arcs.rotation.y = Math.sin(time * 0.2) * 0.04;
      orbit.rotation.z = 0.5 + time * 0.08;
      orbit.rotation.x = 1.18 + Math.sin(time * 0.25) * 0.06;
      halo.material.opacity = 0.48 + Math.sin(time * 0.6) * 0.07;
      coolHalo.material.opacity = 0.42 + Math.sin(time * 0.5 + 1.4) * 0.07;
    },
  };
}
