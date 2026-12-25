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
  TAU,
  hash,
  seg,
  setupStage,
  smoothstep,
  type ServiceSceneContext,
  type ServiceSceneHandle,
} from "./scene-helpers";

/**
 * THE EXCHANGE
 * Product plinths, price tags and order capsules circulate along a brass
 * storefront rail while a checkout gate pulses as each capsule clears it.
 */
export function buildOrderFlowScene(ctx: ServiceSceneContext): ServiceSceneHandle {
  const { scene, quality } = ctx;
  const mobile = quality.mobile;
  const root = new THREE.Group();
  scene.add(root);

  const stage = setupStage(ctx, {
    camera: [0, 2.55, 10.7],
    look: [0, -0.18, 0.1],
    fov: 34,
    mobileFov: 43,
    fog: 0.026,
    floorY: -1.72,
  });

  root.rotation.set(0.06, 0.06, 0);

  const bone = enamelMaterial(PALETTE.ivory, 0.16);
  const boneSoft = enamelMaterial(PALETTE.bone, 0.24);
  const brass = brassMaterial(0.25);
  const graphite = anodizedMaterial("#1c2220", 0.34);
  const dark = anodizedMaterial("#101412", 0.4);
  const silver = new THREE.MeshPhysicalMaterial({
    color: PALETTE.silver,
    metalness: 1,
    roughness: 0.22,
    envMapIntensity: 1.4,
  });
  const signal = signalMaterial(PALETTE.signal, 2.7);
  const verdigris = signalMaterial(PALETTE.verdigrisBright, 2.0);

  const railRadius = 2.32;

  // Concentric rails on a turntable plane.
  const railGroup = new THREE.Group();
  railGroup.rotation.x = -Math.PI / 2;
  railGroup.position.y = -0.42;
  root.add(railGroup);

  const railMain = new THREE.Mesh(
    new THREE.TorusGeometry(railRadius, 0.055, 10, seg(128, quality)),
    graphite,
  );
  railGroup.add(railMain);

  const railTop = new THREE.Mesh(
    new THREE.TorusGeometry(railRadius, 0.022, 8, seg(128, quality)),
    brass,
  );
  railTop.position.z = 0.055;
  railGroup.add(railTop);

  const innerRail = new THREE.Mesh(
    new THREE.TorusGeometry(1.25, 0.025, 8, seg(100, quality)),
    brass,
  );
  railGroup.add(innerRail);

  const railTicks = tickRing(railRadius + 0.28, mobile ? 44 : 64, 0.11, 0.02, boneSoft, 4, 1.5);
  railTicks.position.z = 0.02;
  railGroup.add(railTicks);

  const turntable = new THREE.Mesh(
    new THREE.CircleGeometry(2.02, seg(80, quality)),
    new THREE.MeshPhysicalMaterial({
      color: "#111614",
      metalness: 0.55,
      roughness: 0.34,
      envMapIntensity: 0.85,
    }),
  );
  turntable.position.z = -0.06;
  railGroup.add(turntable);

  // ------------------------------------------------------------------------
  // Product plinths with distinct curated objects
  // ------------------------------------------------------------------------
  const productAngles = [-0.62, -0.08, 0.5, 1.18];
  const plinthGroup = new THREE.Group();
  root.add(plinthGroup);

  const productSpin: THREE.Group[] = [];
  productAngles.forEach((angle, index) => {
    const px = Math.sin(angle) * 1.3;
    const pz = Math.cos(angle) * 1.3 - 0.15;

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.52, 0.24, seg(36, quality)),
      index % 2 === 0 ? graphite : dark,
    );
    base.position.set(px, -0.32, pz);
    plinthGroup.add(base);

    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.47, 0.022, 8, seg(40, quality)),
      brass,
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.set(px, -0.2, pz);
    plinthGroup.add(collar);

    const product = new THREE.Group();
    product.position.set(px, -0.16, pz);
    plinthGroup.add(product);

    if (index === 0) {
      // Perfume / serum bottle
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.23, 0.27, 0.56, 32),
        signalMaterial(PALETTE.signalDeep, 1.4),
      );
      body.position.y = 0.28;
      const shoulder = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 26, 18),
        enamelMaterial(PALETTE.ivory, 0.16),
      );
      shoulder.position.y = 0.56;
      shoulder.scale.y = 0.5;
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.16, 20), brass);
      neck.position.y = 0.68;
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 16), brass);
      cap.position.y = 0.8;
      product.add(body, shoulder, neck, cap);
    } else if (index === 1) {
      // Smart speaker / canister
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.26, 0.3, 0.68, 32),
        bone,
      );
      body.position.y = 0.34;
      const grille = new THREE.Mesh(
        new THREE.CylinderGeometry(0.263, 0.285, 0.34, 32, 1, true),
        dark,
      );
      grille.position.y = 0.32;
      const top = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.022, 8, 36), brass);
      top.rotation.x = Math.PI / 2;
      top.position.y = 0.69;
      const light = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), verdigris);
      light.position.y = 0.72;
      product.add(body, grille, top, light);
    } else if (index === 2) {
      // Watch / ring on a peg
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.46, 14), brass);
      stem.position.y = 0.23;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.07, 16, seg(44, quality)), silver);
      ring.position.y = 0.56;
      const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.04, 32), dark);
      dial.rotation.x = Math.PI / 2;
      dial.position.set(0, 0.56, 0.07);
      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.17, 0.02), signal);
      hand.position.set(0.025, 0.6, 0.1);
      hand.rotation.z = -0.5;
      product.add(stem, ring, dial, hand);
    } else {
      // Boxed object / book
      const box = new THREE.Mesh(plateGeometry(0.58, 0.72, 0.06, 0.3, 0.02), boneSoft);
      box.position.y = 0.42;
      box.rotation.y = -0.3;
      const band = new THREE.Mesh(plateGeometry(0.58, 0.16, 0.02, 0.31, 0.01), signal);
      band.position.y = 0.5;
      band.rotation.y = -0.3;
      band.position.z = 0.005;
      const seal = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.02, 8, 28), brass);
      seal.position.set(0.02, 0.34, 0.19);
      seal.rotation.y = -0.3;
      product.add(box, band, seal);
    }
    productSpin.push(product);

    // Price tag floating on a hairline stalk above each product.
    const tag = new THREE.Group();
    const plate = new THREE.Mesh(plateGeometry(0.44, 0.26, 0.05, 0.035, 0.01), index === 2 ? bone : boneSoft);
    const hole = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.012, 6, 18), brass);
    hole.position.set(-0.15, 0.08, 0.03);
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.012), brass);
    line.position.set(0.05, 0, 0.025);
    line.scale.set(14, 0.6, 0.6);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 10), index % 2 === 0 ? signal : brass);
    dot.position.set(0.12, -0.03, 0.03);
    tag.add(plate, hole, line, dot);
    tag.position.set(px * 0.92, 1.28 + Math.sin(index * 1.7) * 0.1, pz * 0.92);
    tag.rotation.y = -angle * 0.5;
    plinthGroup.add(tag);
  });

  // Centerpiece pedestal with a glowing order orb.
  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.56, 0.9, seg(40, quality)),
    graphite,
  );
  pedestal.position.set(0, 0.02, -0.15);
  root.add(pedestal);
  const pedTop = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.08, seg(40, quality)), brass);
  pedTop.position.set(0, 0.5, -0.15);
  root.add(pedTop);
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 32, 24), signal);
  orb.position.set(0, 0.92, -0.15);
  root.add(orb);
  const orbRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.38, 0.022, 8, seg(60, quality)),
    brass,
  );
  orbRing.position.copy(orb.position);
  orbRing.rotation.x = 1.1;
  root.add(orbRing);
  const orbGlow = addGlowSprite(
    root,
    "rgba(255,160,100,0.85)",
    "rgba(228,80,31,0.22)",
    2.6,
    [0, 0.95, -0.1],
    0.65,
  );

  // ------------------------------------------------------------------------
  // Checkout gate on the rail
  // ------------------------------------------------------------------------
  const gateAngle = 0.72;
  const gate = new THREE.Group();
  gate.position.set(
    Math.sin(gateAngle) * railRadius,
    -0.15,
    Math.cos(gateAngle) * railRadius,
  );
  gate.rotation.y = gateAngle;
  root.add(gate);

  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.2, 0.16), dark);
    post.position.set(side * 0.36, 0.42, 0);
    gate.add(post);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.24), brass);
    foot.position.set(side * 0.36, -0.15, 0);
    gate.add(foot);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.14, 0.22), graphite);
  lintel.position.set(0, 1.04, 0);
  gate.add(lintel);
  const beamMat = new THREE.MeshStandardMaterial({
    color: "#160905",
    emissive: new THREE.Color(PALETTE.signal),
    emissiveIntensity: 2.6,
    roughness: 0.35,
  });
  const beam = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.045, 0.08), beamMat);
  beam.position.set(0, 0.95, 0.08);
  gate.add(beam);
  const gateGlow = addGlowSprite(
    gate,
    "rgba(255,150,90,0.75)",
    "rgba(228,80,31,0.14)",
    1.8,
    [0, 0.9, 0.1],
    0.4,
  );

  // ------------------------------------------------------------------------
  // Order capsules circling the rail
  // ------------------------------------------------------------------------
  const capsuleCount = mobile ? 10 : 16;
  const capsuleGeo = new THREE.CapsuleGeometry(0.085, 0.24, 6, 12);
  const capsuleMats: THREE.Material[] = [bone, signal, brass, verdigris, silver];
  const capsules: Array<{ mesh: THREE.Mesh; offset: number; lane: number; spin: number }> = [];

  for (let i = 0; i < capsuleCount; i += 1) {
    const mesh = new THREE.Mesh(capsuleGeo, capsuleMats[i % capsuleMats.length]!);
    root.add(mesh);
    capsules.push({
      mesh,
      offset: hash(i, 1),
      lane: 0.92 + hash(i, 2) * 0.16,
      spin: hash(i, 3) - 0.5,
    });
  }

  // Sweeping spot / scanner light.
  const sweep = new THREE.Group();
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(1.35, 4.4, 36, 1, true),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color("#ffe6c8"),
      transparent: true,
      opacity: 0.055,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  cone.position.y = 2.0;
  sweep.add(cone);
  const sweepGlow = addGlowSprite(
    sweep,
    "rgba(255,214,176,0.5)",
    "rgba(255,214,176,0.06)",
    2.4,
    [0, -0.05, 0],
    0.4,
  );
  root.add(sweep);

  const pedestalRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.95, 0.012, 6, seg(110, quality)),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color("#c7bfae"),
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  pedestalRing.rotation.x = -Math.PI / 2;
  pedestalRing.position.y = -0.5;
  root.add(pedestalRing);

  return {
    resize: (width, height) => stage.resize(width, height),
    update: (time, _dt, pointer) => {
      stage.update(time, pointer);

      root.rotation.y = 0.06 + Math.sin(time * 0.1) * 0.08 + pointer.x * 0.12;
      root.rotation.x = 0.06 - pointer.y * 0.035 + Math.sin(time * 0.08) * 0.015;

      railTicks.rotation.z = time * 0.06;
      pedestalRing.rotation.z = -time * 0.03;

      plinthGroup.rotation.y = time * 0.085;
      productSpin.forEach((product, index) => {
        product.rotation.y = Math.sin(time * 0.4 + index * 1.3) * 0.3 + time * 0.26 * (index % 2 === 0 ? 1 : -1);
        product.position.y = -0.16 + Math.sin(time * 0.8 + index) * 0.02;
      });

      // Capsules flow around the circular rail.
      let gateNear = 0;
      capsules.forEach((capsule) => {
        const angle = (time * 0.24 + capsule.offset) % 1 * TAU;
        const r = railRadius * capsule.lane;
        const x = Math.sin(angle) * r;
        const z = Math.cos(angle) * r;
        capsule.mesh.position.set(x, -0.14 + Math.sin(time * 2 + capsule.offset * 20) * 0.035, z);
        capsule.mesh.rotation.set(
          Math.PI / 2,
          angle + capsule.spin * time * 0.4,
          Math.sin(angle) * 0.4,
        );
        const delta = Math.atan2(Math.sin(angle - gateAngle), Math.cos(angle - gateAngle));
        const near = Math.exp(-Math.pow(delta * 5, 2));
        gateNear = Math.max(gateNear, near);
        capsule.mesh.scale.setScalar(0.85 + near * 0.25);
      });

      beamMat.emissiveIntensity = 1.8 + gateNear * 3.6 + Math.sin(time * 3) * 0.25;
      gateGlow.material.opacity = 0.3 + gateNear * 0.55;

      orb.rotation.y = time * 0.4;
      orb.scale.setScalar(1 + Math.sin(time * 1.4) * 0.06);
      orbRing.rotation.z = time * 0.3;
      orbRing.rotation.x = 1.1 + Math.sin(time * 0.5) * 0.2;
      orbGlow.material.opacity = 0.55 + Math.sin(time * 1.4) * 0.1;

      // Sweep light orbits the display.
      const sweepAngle = time * 0.3 + 0.6;
      sweep.position.set(Math.sin(sweepAngle) * 1.55, 0.15, Math.cos(sweepAngle) * 1.55);
      sweep.rotation.y = sweepAngle;
      sweep.rotation.x = Math.sin(time * 0.3) * 0.12;
      sweepGlow.material.opacity = 0.35 + smoothstep(0.6, 1, Math.sin(sweepAngle) * 0.5 + 0.5) * 0.2;
    },
  };
}
