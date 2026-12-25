import * as THREE from "three";
import {
  PALETTE,
  addGlowSprite,
  anodizedMaterial,
  arcMaterial,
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

interface SlabRig {
  group: THREE.Group;
  y: number;
  leds: THREE.Mesh[];
  index: number;
  side: number;
}

/**
 * THE RELAY
 * Stacked graphite service monoliths and twin node pylons exchange luminous
 * packets along a closed relay spine and over-and-under return arcs.
 */
export function buildApiRoundtripScene(ctx: ServiceSceneContext): ServiceSceneHandle {
  const { scene, quality } = ctx;
  const mobile = quality.mobile;
  const root = new THREE.Group();
  scene.add(root);

  const stage = setupStage(ctx, {
    camera: [0, 1.25, 10.7],
    look: [0, 0.02, 0],
    fov: 34,
    mobileFov: 42,
    fog: 0.025,
    floorY: -2.05,
  });

  root.rotation.set(0.04, 0.03, 0);

  const bone = enamelMaterial(PALETTE.ivory, 0.17);
  const boneSoft = enamelMaterial(PALETTE.bone, 0.26);
  const brass = brassMaterial(0.25);
  const graphite = anodizedMaterial("#1d2321", 0.32);
  const dark = anodizedMaterial("#101412", 0.4);
  const signal = signalMaterial(PALETTE.signal, 2.7);
  const verdigris = signalMaterial(PALETTE.verdigrisBright, 2.1);
  const silver = new THREE.MeshPhysicalMaterial({
    color: PALETTE.silver,
    metalness: 1,
    roughness: 0.26,
    envMapIntensity: 1.35,
  });

  // ------------------------------------------------------------------------
  // Stacked service monoliths
  // ------------------------------------------------------------------------
  const slabs: SlabRig[] = [];

  const buildStack = (side: number) => {
    const stack = new THREE.Group();
    stack.position.set(side * 2.28, 0, -0.15);
    stack.rotation.y = side < 0 ? 0.42 : -0.42;
    root.add(stack);

    for (let i = 0; i < 4; i += 1) {
      const y = 1.08 - i * 0.72;
      const slab = new THREE.Group();
      slab.position.y = y;

      const bodyMat = i === 0 ? anodizedMaterial("#252c29", 0.3) : i === 3 ? dark : graphite;
      const body = new THREE.Mesh(
        plateGeometry(1.42, 0.48, 0.09, 0.62, 0.03, seg(10, quality)),
        bodyMat,
      );
      slab.add(body);

      // Front faceplate
      const face = new THREE.Mesh(
        plateGeometry(1.2, 0.3, 0.06, 0.04, 0.012),
        i === 0 ? boneSoft : i === 3 ? graphite : dark,
      );
      face.position.z = 0.34;
      slab.add(face);

      // Vent slits
      for (let v = 0; v < 3; v += 1) {
        const slit = new THREE.Mesh(
          new THREE.BoxGeometry(0.36, 0.026, 0.02),
          i === 0 ? dark : brass,
        );
        slit.position.set(-0.28, 0.08 - v * 0.08, 0.372);
        slab.add(slit);
      }

      // Status LEDs
      const leds: THREE.Mesh[] = [];
      for (let l = 0; l < 3; l += 1) {
        const led = new THREE.Mesh(
          new THREE.SphereGeometry(0.038, 12, 10),
          l === 0 ? signal : l === 1 ? verdigris : bone,
        );
        led.position.set(0.36 + l * 0.1, 0.07, 0.37);
        slab.add(led);
        leds.push(led);
      }

      // Side heat fins
      for (let f = 0; f < 4; f += 1) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.3, 0.04), brass);
        fin.position.set(-0.73, 0, -0.18 + f * 0.12);
        slab.add(fin);
      }

      // Rubber/bronze feet between slabs
      if (i < 3) {
        for (const fx of [-0.48, 0.48]) {
          const foot = new THREE.Mesh(
            new THREE.CylinderGeometry(0.05, 0.05, 0.2, 14),
            brass,
          );
          foot.position.set(fx, -0.32, 0);
          slab.add(foot);
        }
      }

      stack.add(slab);
      slabs.push({ group: slab, y, leds, index: i, side });
    }

    // Top antenna / beacon
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.62, 10), brass);
    mast.position.set(0, 1.72, -0.1);
    stack.add(mast);
    const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), side < 0 ? signal : verdigris);
    beacon.position.set(0, 2.06, -0.1);
    stack.add(beacon);

    return stack;
  };

  const leftStack = buildStack(-1);
  const rightStack = buildStack(1);

  // ------------------------------------------------------------------------
  // Node pylons (interlinked node columns)
  // ------------------------------------------------------------------------
  const pylons: Array<{ group: THREE.Group; nodes: THREE.Mesh[]; rod: THREE.Mesh }> = [];

  for (const side of [-1, 1]) {
    const group = new THREE.Group();
    group.position.set(side * 1.16, 0, 0.55);

    const rod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 3.1, 12),
      side < 0 ? brass : silver,
    );
    group.add(rod);

    const nodes: THREE.Mesh[] = [];
    for (let n = 0; n < 5; n += 1) {
      const y = 1.36 - n * 0.68;
      const node = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.16, 0),
        n % 2 === 0 ? bone : side < 0 ? signal : verdigris,
      );
      node.position.y = y;
      group.add(node);
      nodes.push(node);

      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 8, 22), brass);
      collar.position.y = y + 0.24;
      collar.rotation.x = Math.PI / 2;
      group.add(collar);
    }
    root.add(group);
    pylons.push({ group, nodes, rod });
  }

  // ------------------------------------------------------------------------
  // Relay spine: closed central loop + top/bottom return arcs
  // ------------------------------------------------------------------------
  const loopCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0, 1.86, 0.1),
      new THREE.Vector3(1.02, 0.86, 0.3),
      new THREE.Vector3(1.12, -0.58, -0.1),
      new THREE.Vector3(0.1, -1.84, 0.25),
      new THREE.Vector3(-1.04, -0.72, 0.15),
      new THREE.Vector3(-1.08, 0.7, -0.2),
    ],
    true,
    "catmullrom",
    0.5,
  );

  const topArc = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-2.16, 1.08, -0.15),
      new THREE.Vector3(-1.35, 1.95, 0.35),
      new THREE.Vector3(0, 2.22, 0.55),
      new THREE.Vector3(1.35, 1.95, 0.35),
      new THREE.Vector3(2.16, 1.08, -0.15),
    ],
    false,
    "catmullrom",
    0.45,
  );

  const bottomArc = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(2.16, -1.08, -0.15),
      new THREE.Vector3(1.35, -1.95, 0.4),
      new THREE.Vector3(0, -2.22, 0.6),
      new THREE.Vector3(-1.35, -1.95, 0.4),
      new THREE.Vector3(-2.16, -1.08, -0.15),
    ],
    false,
    "catmullrom",
    0.45,
  );

  const addConduit = (
    curve: THREE.Curve<THREE.Vector3>,
    color: string,
    radius: number,
    closed: boolean,
  ) => {
    const outer = new THREE.Mesh(
      new THREE.TubeGeometry(curve, seg(110, quality), radius, 8, closed),
      anodizedMaterial("#222826", 0.34),
    );
    root.add(outer);
    const inner = new THREE.Mesh(
      new THREE.TubeGeometry(curve, seg(110, quality), radius * 0.36, 6, closed),
      arcMaterial(color, 0.8, 2.2),
    );
    root.add(inner);
  };

  addConduit(loopCurve, PALETTE.brassBright, 0.062, true);
  addConduit(topArc, PALETTE.verdigrisBright, 0.045, false);
  addConduit(bottomArc, PALETTE.signal, 0.045, false);

  // Brass collars along the central loop
  for (let i = 0; i < 10; i += 1) {
    const t = i / 10;
    const point = loopCurve.getPointAt(t);
    const tangent = loopCurve.getTangentAt(t);
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.095, 0.026, 8, 24),
      brass,
    );
    collar.position.copy(point);
    collar.lookAt(point.clone().add(tangent));
    root.add(collar);
  }

  // Central relay switcher at the loop heart
  const hub = new THREE.Group();
  hub.position.set(0, 0, 0.2);
  root.add(hub);
  const hubCore = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.42, 2),
    anodizedMaterial("#222825", 0.28),
  );
  hub.add(hubCore);
  const hubSignal = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 18), signal);
  hub.add(hubSignal);
  const hubRingA = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.026, 8, seg(64, quality)),
    brass,
  );
  hub.add(hubRingA);
  const hubRingB = new THREE.Mesh(
    new THREE.TorusGeometry(0.78, 0.016, 6, seg(64, quality), 4.4),
    verdigris,
  );
  hub.add(hubRingB);
  const hubGlow = addGlowSprite(
    hub,
    "rgba(255,160,100,0.65)",
    "rgba(228,80,31,0.16)",
    2.6,
    [0, 0, 0.1],
    0.5,
  );

  // ------------------------------------------------------------------------
  // Travelling packets
  // ------------------------------------------------------------------------
  const packetGeo = new THREE.BoxGeometry(0.15, 0.15, 0.15);
  const edgeGeo = new THREE.EdgesGeometry(packetGeo);
  const packetMats: THREE.Material[] = [bone, signal, verdigris, brass, silver];
  const packets: Array<{
    mesh: THREE.Mesh;
    edge: THREE.LineSegments;
    curve: THREE.CatmullRomCurve3;
    offset: number;
    speed: number;
    closed: boolean;
    reverse: boolean;
  }> = [];

  const addPackets = (
    curve: THREE.CatmullRomCurve3,
    count: number,
    speed: number,
    closed: boolean,
    reverse = false,
  ) => {
    for (let i = 0; i < count; i += 1) {
      const mesh = new THREE.Mesh(packetGeo, packetMats[(i + (reverse ? 2 : 0)) % packetMats.length]!);
      const edge = new THREE.LineSegments(
        edgeGeo,
        new THREE.LineBasicMaterial({ color: new THREE.Color(PALETTE.ground), transparent: true, opacity: 0.65 }),
      );
      mesh.add(edge);
      root.add(mesh);
      packets.push({
        mesh,
        edge,
        curve,
        offset: hash(i, reverse ? 21 : 9) + i / count,
        speed,
        closed,
        reverse,
      });
    }
  };

  addPackets(loopCurve, mobile ? 6 : 9, 0.13, true);
  addPackets(topArc, mobile ? 2 : 3, 0.2, false);
  addPackets(bottomArc, mobile ? 2 : 3, 0.2, false, true);

  // Small pulse beads on the two node pylons.
  const beadGeo = new THREE.SphereGeometry(0.05, 12, 10);
  const beads: Array<{ mesh: THREE.Mesh; side: number; offset: number; up: boolean }> = [];
  for (const side of [-1, 1]) {
    for (let b = 0; b < 3; b += 1) {
      const mesh = new THREE.Mesh(beadGeo, side < 0 ? signal : verdigris);
      root.add(mesh);
      beads.push({
        mesh,
        side,
        offset: hash(b, side + 4),
        up: (b + (side > 0 ? 1 : 0)) % 2 === 0,
      });
    }
  }

  // Backdrop tick ring + warm/cool auras
  const backdrop = new THREE.Mesh(
    new THREE.TorusGeometry(2.95, 0.012, 6, seg(120, quality)),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color("#a9a396"),
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  backdrop.position.z = -1.25;
  backdrop.scale.y = 0.84;
  root.add(backdrop);
  const backdropTicks = tickRing(2.95, mobile ? 36 : 52, 0.11, 0.02, boneSoft, 4, 1.5);
  backdropTicks.scale.y = 0.84;
  backdropTicks.position.z = -1.3;
  root.add(backdropTicks);

  const warmGlow = addGlowSprite(
    root,
    "rgba(255,170,110,0.42)",
    "rgba(228,80,31,0.1)",
    7.4,
    [0, 0.1, -1.4],
    0.5,
  );
  const coolGlow = addGlowSprite(
    root,
    "rgba(118,198,184,0.34)",
    "rgba(46,128,113,0.08)",
    6.4,
    [0.6, -0.7, -1.2],
    0.42,
  );

  const up = new THREE.Vector3(0, 1, 0);
  const tangent = new THREE.Vector3();

  return {
    resize: (width, height) => stage.resize(width, height),
    update: (time, _dt, pointer) => {
      stage.update(time, pointer);

      root.rotation.y = 0.03 + Math.sin(time * 0.1) * 0.09 + pointer.x * 0.13;
      root.rotation.x = 0.04 - pointer.y * 0.045 + Math.sin(time * 0.08) * 0.015;

      // Stack breathing
      leftStack.position.y = Math.sin(time * 0.5) * 0.035;
      rightStack.position.y = Math.sin(time * 0.5 + 1.7) * 0.035;
      slabs.forEach((slab) => {
        const pulse = 1 + Math.sin(time * 1.2 + slab.index * 0.9 + slab.side) * 0.012;
        slab.group.scale.setScalar(pulse);
        slab.group.position.y = slab.y + Math.sin(time * 0.7 + slab.index * 0.7) * 0.018;
        slab.leds.forEach((led, li) => {
          const blink = Math.sin(time * (1.8 + li * 0.7) + slab.index * 1.3 + slab.side * 2);
          const s = 0.75 + Math.max(0, blink) * 0.9;
          led.scale.setScalar(s);
        });
      });

      // Pylons: nodes pulse vertically in sequence
      pylons.forEach((pylon, pIndex) => {
        pylon.group.position.y = Math.sin(time * 0.45 + pIndex * 2.1) * 0.04;
        pylon.nodes.forEach((node, nIndex) => {
          const wave = Math.sin(time * 1.7 - nIndex * 0.8 + pIndex * 1.4);
          node.rotation.y = time * 0.5 + nIndex * 0.4;
          node.rotation.x = Math.sin(time * 0.5 + nIndex) * 0.3;
          node.scale.setScalar(0.86 + Math.max(0, wave) * 0.42);
        });
      });

      // Hub
      hubCore.rotation.y = time * 0.24;
      hubCore.rotation.x = time * 0.14;
      hubSignal.scale.setScalar(1 + Math.sin(time * 2.0) * 0.12);
      hubRingA.rotation.x = time * 0.34;
      hubRingA.rotation.y = time * 0.2;
      hubRingB.rotation.z = time * 0.3;
      hubRingB.rotation.y = Math.PI / 2 + time * 0.16;
      hubGlow.material.opacity = 0.45 + Math.sin(time * 1.5) * 0.08;

      // Packets riding conduits
      packets.forEach((packet, index) => {
        let t = (time * packet.speed + packet.offset) % 1;
        if (packet.reverse) t = 1 - t;
        const point = packet.curve.getPointAt(t);
        packet.curve.getTangentAt(t, tangent);
        if (packet.reverse) tangent.multiplyScalar(-1);
        packet.mesh.position.copy(point);
        packet.mesh.quaternion.setFromUnitVectors(up, tangent.lengthSq() > 0.0001 ? tangent.normalize() : up);
        let edgeFade = 1;
        if (!packet.closed) {
          edgeFade = smoothstep(0, 0.08, t) * (1 - smoothstep(0.92, 1, t));
        }
        const scale = (0.45 + edgeFade * 0.7) * (0.92 + Math.sin(time * 3 + index) * 0.08);
        packet.mesh.scale.setScalar(scale);
      });

      // Beads rise and fall along the pylons
      beads.forEach((bead, index) => {
        const t = (time * 0.34 + bead.offset) % 1;
        const y = bead.up ? -1.45 + t * 2.9 : 1.45 - t * 2.9;
        const x = bead.side * 1.16;
        bead.mesh.position.set(x, y, 0.66);
        bead.mesh.scale.setScalar(0.6 + Math.sin(Math.PI * t) * 0.9);
        bead.mesh.position.x += Math.sin(time * 2 + index) * 0.03;
      });

      backdrop.rotation.z = time * 0.03;
      backdropTicks.rotation.z = -time * 0.045;
      warmGlow.material.opacity = 0.44 + Math.sin(time * 0.6) * 0.06;
      coolGlow.material.opacity = 0.38 + Math.sin(time * 0.5 + 1.6) * 0.06;
    },
  };
}
